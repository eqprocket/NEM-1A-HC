import os
import json
import zipfile
import io
import shutil
from flask import Blueprint, request, jsonify, send_from_directory, current_app, send_file, after_this_request
from werkzeug.utils import secure_filename
from src.models import db, Foto, Audio, ThemeSetting, User
from flask_jwt_extended import jwt_required, get_jwt_identity
from werkzeug.datastructures import FileStorage
import datetime

gallery_bp = Blueprint('gallery', __name__)

ALLOWED_EXTENSIONS_FOTOS = {'png', 'jpg', 'jpeg', 'gif'}
ALLOWED_EXTENSIONS_AUDIOS = {'mp3', 'wav', 'ogg', 'm4a'}

def allowed_file(filename, allowed_extensions):
    return '.' in filename and filename.rsplit('.', 1)[1].lower() in allowed_extensions

def ensure_upload_folders():
    # Use config upload folder
    upload_folder = current_app.config['UPLOAD_FOLDER']
    os.makedirs(os.path.join(upload_folder, 'fotos'), exist_ok=True)
    os.makedirs(os.path.join(upload_folder, 'audios'), exist_ok=True)

def handle_file_upload(file, subfolder, allowed_extensions):
    if not file or file.filename == '': return None, 'Nenhum arquivo foi selecionado', 0
    if not allowed_file(file.filename, allowed_extensions): return None, 'Tipo de arquivo não permitido', 0

    file.seek(0, os.SEEK_END)
    file_size = file.tell()
    file.seek(0)

    filename = secure_filename(file.filename)
    import time
    filename = f"{int(time.time())}_{filename}"

    # Absolute path based on config
    upload_folder = os.path.join(current_app.config['UPLOAD_FOLDER'], subfolder)
    filepath = os.path.join(upload_folder, filename)

    # Relative path for DB (e.g., 'fotos/filename.jpg')
    # We store relative to UPLOAD_FOLDER so we can join it later
    # Or store relative to subfolder?
    # Previous implementation stored relative to root which was confusing.
    # Let's store 'fotos/filename.jpg' which is relative to UPLOAD_FOLDER.
    relative_db_path = f"{subfolder}/{filename}"

    try:
        file.save(filepath)
        return relative_db_path, None, file_size
    except Exception as e:
        current_app.logger.error(f"Erro ao salvar arquivo {filename}: {e}")
        return None, f'Erro ao salvar arquivo: {str(e)}', 0

def delete_file_from_disk(file_path_relative):
    if not file_path_relative: return
    try:
        # Reconstruct full path using config
        full_path = os.path.join(current_app.config['UPLOAD_FOLDER'], file_path_relative)
        if os.path.exists(full_path):
            os.remove(full_path)
    except Exception as e:
        current_app.logger.error(f"Erro ao deletar arquivo {file_path_relative}: {e}")

@gallery_bp.route('/theme', methods=['GET'])
def get_theme_settings():
    settings = ThemeSetting.query.all()
    return jsonify({s.key: s.value for s in settings})

@gallery_bp.route('/theme', methods=['POST'])
@jwt_required()
def update_theme_settings():
    data = request.get_json()
    for key, value in data.items():
        setting = ThemeSetting.query.get(key)
        if setting: setting.value = value
        else: db.session.add(ThemeSetting(key=key, value=value))
    db.session.commit()
    return jsonify({'message': 'Tema atualizado com sucesso!'})

@gallery_bp.route('/fotos', methods=['GET'])
@jwt_required()
def listar_fotos():
    current_user_id = get_jwt_identity()
    page = request.args.get('page', 1, type=int)
    per_page = request.args.get('per_page', 8, type=int)

    pagination = Foto.query.filter_by(user_id=current_user_id).order_by(Foto.created_at.desc()).paginate(page=page, per_page=per_page, error_out=False)

    # Placeholder Ad Logic
    ads = []
    if page % 2 != 0: # Example: Insert ad on odd pages
        ads.append({'type': 'banner', 'content': 'Place your Ad here', 'id': 'ad-123'})

    return jsonify({
        'fotos': [foto.to_dict() for foto in pagination.items],
        'total_pages': pagination.pages,
        'current_page': page,
        'has_next': pagination.has_next,
        'ads': ads
    })

@gallery_bp.route('/fotos', methods=['POST'])
@jwt_required()
def adicionar_foto():
    current_user_id = get_jwt_identity()
    user = User.query.get(current_user_id)

    ensure_upload_folders()
    if 'foto' not in request.files: return jsonify({'erro': 'Nenhuma foto foi enviada'}), 400
    file, nome = request.files['foto'], request.form.get('nome')
    if not nome: return jsonify({'erro': 'Nome é obrigatório'}), 400

    # Check quota
    file.seek(0, os.SEEK_END)
    file_size = file.tell()
    file.seek(0)

    if not user.can_upload(file_size):
        return jsonify({'erro': 'Storage quota exceeded'}), 403

    filepath, error, size = handle_file_upload(file, 'fotos', ALLOWED_EXTENSIONS_FOTOS)
    if error: return jsonify({'erro': error}), 400

    nova_foto = Foto(nome=nome, caminho_foto=filepath, user_id=current_user_id, size_bytes=size)
    user.storage_usage += size

    db.session.add(nova_foto)
    db.session.commit()
    return jsonify(nova_foto.to_dict()), 201

@gallery_bp.route('/fotos/<foto_id>', methods=['PUT'])
@jwt_required()
def editar_foto(foto_id):
    current_user_id = get_jwt_identity()
    foto = Foto.query.filter_by(id=foto_id, user_id=current_user_id).first_or_404()

    if 'nome' in request.form and request.form['nome']:
        foto.nome = request.form['nome']

    if 'foto' in request.files and request.files['foto'].filename != '':
        user = User.query.get(current_user_id)
        file = request.files['foto']
        file.seek(0, os.SEEK_END)
        new_size = file.tell()
        file.seek(0)

        diff_size = new_size - foto.size_bytes
        if user.storage_usage + diff_size > (1024 * 1024 * 1024):
             return jsonify({'erro': 'Storage quota exceeded'}), 403

        delete_file_from_disk(foto.caminho_foto)
        novo_caminho, erro, size = handle_file_upload(file, 'fotos', ALLOWED_EXTENSIONS_FOTOS)
        if erro: return jsonify({'erro': erro}), 400

        user.storage_usage += diff_size
        foto.caminho_foto, foto.crop_data = novo_caminho, None
        foto.size_bytes = size

    db.session.commit()
    return jsonify(foto.to_dict())

@gallery_bp.route('/fotos/<foto_id>', methods=['DELETE'])
@jwt_required()
def remover_foto(foto_id):
    current_user_id = get_jwt_identity()
    foto = Foto.query.filter_by(id=foto_id, user_id=current_user_id).first_or_404()
    user = User.query.get(current_user_id)

    delete_file_from_disk(foto.caminho_foto)
    user.storage_usage -= foto.size_bytes

    for audio in foto.audios:
        delete_file_from_disk(audio.caminho_audio)
        user.storage_usage -= audio.size_bytes
        if audio.caminho_foto_audio:
            delete_file_from_disk(audio.caminho_foto_audio)

    db.session.delete(foto)
    db.session.commit()
    return jsonify({'message': 'Foto removida com sucesso'})

@gallery_bp.route('/fotos/<foto_id>/crop', methods=['PUT'])
@jwt_required()
def salvar_crop_foto(foto_id):
    current_user_id = get_jwt_identity()
    foto = Foto.query.filter_by(id=foto_id, user_id=current_user_id).first_or_404()
    data = request.get_json()
    if 'crop_data' not in data: return jsonify({'erro': 'Dados de recorte não fornecidos'}), 400
    foto.crop_data = json.dumps(data['crop_data'])
    db.session.commit()
    return jsonify(foto.to_dict())

@gallery_bp.route('/fotos/<foto_id>/audios', methods=['POST'])
@jwt_required()
def adicionar_audio(foto_id):
    current_user_id = get_jwt_identity()
    foto = Foto.query.filter_by(id=foto_id, user_id=current_user_id).first_or_404()
    user = User.query.get(current_user_id)

    ensure_upload_folders()
    if 'audio' not in request.files: return jsonify({'erro': 'Nenhum áudio foi enviado'}), 400

    file_audio = request.files['audio']
    file_audio.seek(0, os.SEEK_END)
    audio_size = file_audio.tell()
    file_audio.seek(0)

    if not user.can_upload(audio_size):
        return jsonify({'erro': 'Storage quota exceeded'}), 403

    nome_audio, descricao = request.form.get('nome_audio'), request.form.get('descricao', '')
    if not nome_audio: return jsonify({'erro': 'Nome do áudio é obrigatório'}), 400

    filepath_audio, error_audio, size_audio = handle_file_upload(file_audio, 'audios', ALLOWED_EXTENSIONS_AUDIOS)
    if error_audio: return jsonify({'erro': error_audio}), 400

    caminho_foto_do_audio = None
    if 'foto_audio' in request.files and request.files['foto_audio'].filename != '':
        filepath_foto, error_foto, size_foto = handle_file_upload(request.files['foto_audio'], 'fotos', ALLOWED_EXTENSIONS_FOTOS)
        if not error_foto:
            caminho_foto_do_audio = filepath_foto

    novo_audio = Audio(id_foto=foto_id, nome_audio=nome_audio, caminho_audio=filepath_audio, descricao=descricao, caminho_foto_audio=caminho_foto_do_audio, size_bytes=size_audio)
    user.storage_usage += size_audio

    db.session.add(novo_audio)
    db.session.commit()
    return jsonify(novo_audio.to_dict()), 201

@gallery_bp.route('/audios/<audio_id>', methods=['PUT'])
@jwt_required()
def editar_audio(audio_id):
    current_user_id = get_jwt_identity()
    audio = Audio.query.join(Foto).filter(Audio.id == audio_id, Foto.user_id == current_user_id).first_or_404()

    if 'nome_audio' in request.form and request.form['nome_audio']: audio.nome_audio = request.form['nome_audio']
    if 'descricao' in request.form: audio.descricao = request.form['descricao']

    if 'audio' in request.files and request.files['audio'].filename != '':
        user = User.query.get(current_user_id)
        file = request.files['audio']
        file.seek(0, os.SEEK_END)
        new_size = file.tell()
        file.seek(0)

        diff_size = new_size - audio.size_bytes
        if user.storage_usage + diff_size > (1024 * 1024 * 1024):
             return jsonify({'erro': 'Storage quota exceeded'}), 403

        delete_file_from_disk(audio.caminho_audio)
        novo_caminho, erro, size = handle_file_upload(request.files['audio'], 'audios', ALLOWED_EXTENSIONS_AUDIOS)
        if erro: return jsonify({'erro': erro}), 400

        user.storage_usage += diff_size
        audio.caminho_audio = novo_caminho
        audio.size_bytes = size

    if 'foto_audio' in request.files and request.files['foto_audio'].filename != '':
        delete_file_from_disk(audio.caminho_foto_audio)
        novo_caminho, erro, _ = handle_file_upload(request.files['foto_audio'], 'fotos', ALLOWED_EXTENSIONS_FOTOS)
        if erro: return jsonify({'erro': erro}), 400
        audio.caminho_foto_audio = novo_caminho

    db.session.commit()
    return jsonify(audio.to_dict())

@gallery_bp.route('/audios/<audio_id>', methods=['DELETE'])
@jwt_required()
def remover_audio(audio_id):
    current_user_id = get_jwt_identity()
    audio = Audio.query.join(Foto).filter(Audio.id == audio_id, Foto.user_id == current_user_id).first_or_404()
    user = User.query.get(current_user_id)

    delete_file_from_disk(audio.caminho_audio)
    delete_file_from_disk(audio.caminho_foto_audio)

    user.storage_usage -= audio.size_bytes

    db.session.delete(audio)
    db.session.commit()
    return jsonify({'mensagem': 'Áudio removido com sucesso'})

@gallery_bp.route('/uploads/<path:filename>')
def serve_upload(filename):
    # Serve files from the configured UPLOAD_FOLDER
    # Route handles both 'fotos/x.jpg' and 'audios/y.mp3' because of <path:filename>
    return send_from_directory(current_app.config['UPLOAD_FOLDER'], filename)

# --- TAKEOUT & LIFECYCLE ---

@gallery_bp.route('/user/takeout', methods=['GET'])
@jwt_required()
def takeout():
    current_user_id = get_jwt_identity()
    user = User.query.get(current_user_id)

    if user.last_takeout_date:
        delta = datetime.datetime.utcnow() - user.last_takeout_date
        if delta.days < 7:
            return jsonify({'erro': f'Takeout available in {7 - delta.days} days'}), 429

    temp_zip_path = os.path.join(current_app.config['UPLOAD_FOLDER'], f'takeout_{user.id}.zip')

    with zipfile.ZipFile(temp_zip_path, 'w', zipfile.ZIP_DEFLATED) as zipf:
        fotos = Foto.query.filter_by(user_id=user.id).all()
        for foto in fotos:
            full_path = os.path.join(current_app.config['UPLOAD_FOLDER'], foto.caminho_foto)
            if os.path.exists(full_path):
                zipf.write(full_path, arcname=foto.caminho_foto)

            for audio in foto.audios:
                full_audio_path = os.path.join(current_app.config['UPLOAD_FOLDER'], audio.caminho_audio)
                if os.path.exists(full_audio_path):
                    zipf.write(full_audio_path, arcname=audio.caminho_audio)

    user.last_takeout_date = datetime.datetime.utcnow()
    db.session.commit()

    # Use after_this_request to ensure file is deleted after sending
    @after_this_request
    def remove_file(response):
        try:
            os.remove(temp_zip_path)
        except Exception as error:
            current_app.logger.error("Error removing or closing downloaded file handle", error)
        return response

    return send_file(temp_zip_path, as_attachment=True, download_name='takeout.zip')

@gallery_bp.route('/user/delete', methods=['POST'])
@jwt_required()
def delete_account():
    current_user_id = get_jwt_identity()
    user = User.query.get(current_user_id)
    data = request.get_json()

    if user.password_hash:
        if not data or not data.get('password'):
             return jsonify({'erro': 'Password required to delete account'}), 400
        if not check_password_hash(user.password_hash, data.get('password')):
             return jsonify({'erro': 'Invalid password'}), 401

    fotos = Foto.query.filter_by(user_id=user.id).all()
    for foto in fotos:
        delete_file_from_disk(foto.caminho_foto)
        for audio in foto.audios:
            delete_file_from_disk(audio.caminho_audio)
            delete_file_from_disk(audio.caminho_foto_audio)

    db.session.delete(user)
    db.session.commit()

    return jsonify({'message': 'Account and all data deleted'})
