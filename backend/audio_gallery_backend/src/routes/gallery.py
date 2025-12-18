import os
import json
import time
from flask import Blueprint, request, jsonify, send_from_directory, current_app
from werkzeug.utils import secure_filename
from src.extensions import db
from src.models.gallery import Foto, Audio, ThemeSetting
from src.routes.auth import token_required
from werkzeug.security import check_password_hash, generate_password_hash

gallery_bp = Blueprint('gallery', __name__)

UPLOAD_FOLDER_FOTOS = 'uploads/fotos'
UPLOAD_FOLDER_AUDIOS = 'uploads/audios'
ALLOWED_EXTENSIONS_FOTOS = {'png', 'jpg', 'jpeg', 'gif'}
ALLOWED_EXTENSIONS_AUDIOS = {'mp3', 'wav', 'ogg', 'm4a'}

def allowed_file(filename, allowed_extensions):
    return '.' in filename and filename.rsplit('.', 1)[1].lower() in allowed_extensions

def ensure_upload_folders():
    os.makedirs(os.path.join(current_app.root_path, UPLOAD_FOLDER_FOTOS), exist_ok=True)
    os.makedirs(os.path.join(current_app.root_path, UPLOAD_FOLDER_AUDIOS), exist_ok=True)

def handle_file_upload(file, upload_folder, allowed_extensions):
    if not file or file.filename == '': return None, 'Nenhum arquivo foi selecionado', 0
    if not allowed_file(file.filename, allowed_extensions): return None, 'Tipo de arquivo não permitido', 0
    filename = secure_filename(file.filename)
    filename = f"{int(time.time())}_{filename}"
    absolute_upload_folder = os.path.join(current_app.root_path, upload_folder)
    filepath = os.path.join(absolute_upload_folder, filename)
    relative_filepath = os.path.join(upload_folder, filename).replace('\\', '/')
    try:
        file.save(filepath)
        file_size = os.path.getsize(filepath)
        return relative_filepath, None, file_size
    except Exception as e:
        current_app.logger.error(f"Erro ao salvar arquivo {filename}: {e}")
        return None, f'Erro ao salvar arquivo: {str(e)}', 0

def delete_file_from_disk(file_path_relative):
    if not file_path_relative: return 0
    try:
        full_path = os.path.join(current_app.root_path, file_path_relative)
        if os.path.exists(full_path):
            size = os.path.getsize(full_path)
            os.remove(full_path)
            return size
    except Exception as e:
        current_app.logger.error(f"Erro ao deletar arquivo {file_path_relative}: {e}")
    return 0

@gallery_bp.route('/theme', methods=['GET'])
def get_theme_settings():
    settings = ThemeSetting.query.all()
    return jsonify({s.key: s.value for s in settings})

@gallery_bp.route('/theme', methods=['POST'])
@token_required
def update_theme_settings(current_user):
    data = request.get_json()
    for key, value in data.items():
        setting = ThemeSetting.query.get(key)
        if setting: setting.value = value
        else: db.session.add(ThemeSetting(key=key, value=value))
    db.session.commit()
    return jsonify({'message': 'Tema atualizado com sucesso!'})

@gallery_bp.route('/fotos', methods=['GET'])
@token_required
def listar_fotos(current_user):
    page = request.args.get('page', 1, type=int)
    per_page = request.args.get('per_page', 8, type=int)
    pagination = Foto.query.filter_by(user_id=current_user.id).order_by(Foto.id.desc()).paginate(page=page, per_page=per_page, error_out=False)
    return jsonify({
        'fotos': [foto.to_dict() for foto in pagination.items],
        'total_pages': pagination.pages,
        'current_page': page,
        'has_next': pagination.has_next
    })

@gallery_bp.route('/fotos', methods=['POST'])
@token_required
def adicionar_foto(current_user):
    ensure_upload_folders()

    if current_user.quota_used >= current_user.quota_limit:
        return jsonify({'erro': 'Limite de armazenamento excedido (1GB)'}), 403

    if 'foto' not in request.files: return jsonify({'erro': 'Nenhuma foto foi enviada'}), 400
    file, nome = request.files['foto'], request.form.get('nome')
    if not nome: return jsonify({'erro': 'Nome é obrigatório'}), 400

    filepath, error, size = handle_file_upload(file, UPLOAD_FOLDER_FOTOS, ALLOWED_EXTENSIONS_FOTOS)
    if error: return jsonify({'erro': error}), 400

    current_user.quota_used += size

    nova_foto = Foto(nome=nome, caminho_foto=filepath, user_id=current_user.id)
    db.session.add(nova_foto)
    db.session.commit()
    return jsonify(nova_foto.to_dict()), 201

@gallery_bp.route('/fotos/<foto_id>', methods=['PUT'])
@token_required
def editar_foto(current_user, foto_id):
    foto = Foto.query.filter_by(id=foto_id, user_id=current_user.id).first_or_404()

    if 'nome' in request.form and request.form['nome']:
        foto.nome = request.form['nome']

    if 'foto' in request.files and request.files['foto'].filename != '':
        old_size = delete_file_from_disk(foto.caminho_foto)
        novo_caminho, erro, new_size = handle_file_upload(request.files['foto'], UPLOAD_FOLDER_FOTOS, ALLOWED_EXTENSIONS_FOTOS)
        if erro: return jsonify({'erro': erro}), 400

        current_user.quota_used = current_user.quota_used - old_size + new_size
        foto.caminho_foto, foto.crop_data = novo_caminho, None

    db.session.commit()
    return jsonify(foto.to_dict())

@gallery_bp.route('/fotos/<foto_id>', methods=['DELETE'])
@token_required
def remover_foto(current_user, foto_id):
    foto = Foto.query.filter_by(id=foto_id, user_id=current_user.id).first_or_404()

    size = delete_file_from_disk(foto.caminho_foto)
    current_user.quota_used -= size

    for audio in foto.audios:
         s1 = delete_file_from_disk(audio.caminho_audio)
         s2 = delete_file_from_disk(audio.caminho_foto_audio)
         current_user.quota_used -= (s1 + s2)

    db.session.delete(foto)
    db.session.commit()
    return jsonify({'message': 'Foto removida com sucesso'})

@gallery_bp.route('/fotos/<foto_id>/crop', methods=['PUT'])
@token_required
def salvar_crop_foto(current_user, foto_id):
    foto = Foto.query.filter_by(id=foto_id, user_id=current_user.id).first_or_404()
    data = request.get_json()
    if 'crop_data' not in data: return jsonify({'erro': 'Dados de recorte não fornecidos'}), 400
    foto.crop_data = json.dumps(data['crop_data'])
    db.session.commit()
    return jsonify(foto.to_dict())

@gallery_bp.route('/fotos/<foto_id>/audios', methods=['POST'])
@token_required
def adicionar_audio(current_user, foto_id):
    ensure_upload_folders()
    Foto.query.filter_by(id=foto_id, user_id=current_user.id).first_or_404()

    if current_user.quota_used >= current_user.quota_limit:
        return jsonify({'erro': 'Limite de armazenamento excedido (1GB)'}), 403

    if 'audio' not in request.files: return jsonify({'erro': 'Nenhum áudio foi enviado'}), 400
    file_audio, nome_audio, descricao = request.files['audio'], request.form.get('nome_audio'), request.form.get('descricao', '')
    if not nome_audio: return jsonify({'erro': 'Nome do áudio é obrigatório'}), 400

    filepath_audio, error_audio, size_audio = handle_file_upload(file_audio, UPLOAD_FOLDER_AUDIOS, ALLOWED_EXTENSIONS_AUDIOS)
    if error_audio: return jsonify({'erro': error_audio}), 400

    current_user.quota_used += size_audio

    caminho_foto_do_audio = None
    if 'foto_audio' in request.files and request.files['foto_audio'].filename != '':
        filepath_foto, error_foto, size_foto = handle_file_upload(request.files['foto_audio'], UPLOAD_FOLDER_FOTOS, ALLOWED_EXTENSIONS_FOTOS)
        if not error_foto:
            caminho_foto_do_audio = filepath_foto
            current_user.quota_used += size_foto

    novo_audio = Audio(id_foto=foto_id, user_id=current_user.id, nome_audio=nome_audio, caminho_audio=filepath_audio, descricao=descricao, caminho_foto_audio=caminho_foto_do_audio)
    db.session.add(novo_audio)
    db.session.commit()
    return jsonify(novo_audio.to_dict()), 201

@gallery_bp.route('/audios/<audio_id>', methods=['PUT'])
@token_required
def editar_audio(current_user, audio_id):
    audio = Audio.query.filter_by(id=audio_id, user_id=current_user.id).first_or_404()
    if 'nome_audio' in request.form and request.form['nome_audio']: audio.nome_audio = request.form['nome_audio']
    if 'descricao' in request.form: audio.descricao = request.form['descricao']

    if 'audio' in request.files and request.files['audio'].filename != '':
        old_size = delete_file_from_disk(audio.caminho_audio)
        novo_caminho, erro, new_size = handle_file_upload(request.files['audio'], UPLOAD_FOLDER_AUDIOS, ALLOWED_EXTENSIONS_AUDIOS)
        if erro: return jsonify({'erro': erro}), 400
        audio.caminho_audio = novo_caminho
        current_user.quota_used = current_user.quota_used - old_size + new_size

    if 'foto_audio' in request.files and request.files['foto_audio'].filename != '':
        old_size = delete_file_from_disk(audio.caminho_foto_audio)
        novo_caminho, erro, new_size = handle_file_upload(request.files['foto_audio'], UPLOAD_FOLDER_FOTOS, ALLOWED_EXTENSIONS_FOTOS)
        if erro: return jsonify({'erro': erro}), 400
        audio.caminho_foto_audio = novo_caminho
        current_user.quota_used = current_user.quota_used - old_size + new_size

    db.session.commit()
    return jsonify(audio.to_dict())

@gallery_bp.route('/audios/<audio_id>', methods=['DELETE'])
@token_required
def remover_audio(current_user, audio_id):
    audio = Audio.query.filter_by(id=audio_id, user_id=current_user.id).first_or_404()

    s1 = delete_file_from_disk(audio.caminho_audio)
    s2 = delete_file_from_disk(audio.caminho_foto_audio)
    current_user.quota_used -= (s1 + s2)

    db.session.delete(audio)
    db.session.commit()
    return jsonify({'mensagem': 'Áudio removido com sucesso'})

@gallery_bp.route('/uploads/fotos/<filename>')
def serve_foto(filename):
    return send_from_directory(os.path.join(current_app.root_path, UPLOAD_FOLDER_FOTOS), filename)

@gallery_bp.route('/uploads/audios/<filename>')
def serve_audio(filename):
    return send_from_directory(os.path.join(current_app.root_path, UPLOAD_FOLDER_AUDIOS), filename)

@gallery_bp.route('/gallery-privacy', methods=['POST'])
@token_required
def set_gallery_privacy(current_user):
    data = request.get_json()
    password = data.get('password')

    if not password:
        # Remove password (make public)
        current_user.gallery_password_hash = None
        db.session.commit()
        return jsonify({'message': 'Galeria agora é pública (sem senha).'})

    # Set password
    current_user.gallery_password_hash = generate_password_hash(password)
    db.session.commit()
    return jsonify({'message': 'Galeria protegida por senha.'})

@gallery_bp.route('/public/user/<username>', methods=['POST'])
def get_user_gallery(username):
    from src.models.user import User
    user = User.query.filter_by(username=username).first_or_404()

    # Check if gallery is protected
    if user.gallery_password_hash:
        data = request.get_json() or {}
        password = data.get('password')

        if not password:
            return jsonify({'error': 'Password required', 'password_required': True}), 401

        if not check_password_hash(user.gallery_password_hash, password):
             return jsonify({'error': 'Incorrect password', 'password_required': True}), 401

    fotos = Foto.query.filter_by(user_id=user.id).all()

    return jsonify({
        'user': user.username,
        'fotos': [foto.to_dict() for foto in fotos]
    })
