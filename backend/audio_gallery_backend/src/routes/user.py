import os
import zipfile
import datetime
import shutil
from flask import Blueprint, jsonify, current_app, send_file, request
from src.extensions import db
from src.routes.auth import token_required
from src.models.user import User
from src.models.gallery import Foto, Audio

user_bp = Blueprint('user', __name__)

@user_bp.route('/takeout', methods=['GET'])
@token_required
def takeout(current_user):
    # Check 7 days limit
    if current_user.last_takeout:
        days_since = (datetime.datetime.utcnow() - current_user.last_takeout).days
        if days_since < 7:
            return jsonify({'erro': f'Takeout disponível apenas a cada 7 dias. Tente novamente em {7 - days_since} dias.'}), 429

    # Generate Zip
    # Create a temporary directory or directly stream?
    # Better to create a temp file.

    zip_filename = f"takeout_{current_user.username}_{int(datetime.datetime.utcnow().timestamp())}.zip"
    zip_path = os.path.join(current_app.root_path, 'temp', zip_filename)
    os.makedirs(os.path.dirname(zip_path), exist_ok=True)

    fotos = Foto.query.filter_by(user_id=current_user.id).all()
    audios = Audio.query.filter_by(user_id=current_user.id).all()

    try:
        with zipfile.ZipFile(zip_path, 'w') as zipf:
            # Add Photos
            for foto in fotos:
                full_path = os.path.join(current_app.root_path, foto.caminho_foto)
                if os.path.exists(full_path):
                    zipf.write(full_path, arcname=os.path.join('fotos', os.path.basename(foto.caminho_foto)))

            # Add Audios
            for audio in audios:
                full_path = os.path.join(current_app.root_path, audio.caminho_audio)
                if os.path.exists(full_path):
                    zipf.write(full_path, arcname=os.path.join('audios', os.path.basename(audio.caminho_audio)))

                if audio.caminho_foto_audio:
                    full_path_fa = os.path.join(current_app.root_path, audio.caminho_foto_audio)
                    if os.path.exists(full_path_fa):
                         zipf.write(full_path_fa, arcname=os.path.join('audios_fotos', os.path.basename(audio.caminho_foto_audio)))

        # Update last_takeout
        current_user.last_takeout = datetime.datetime.utcnow()
        db.session.commit()

        return send_file(zip_path, as_attachment=True, download_name=zip_filename)

    except Exception as e:
        current_app.logger.error(f"Erro ao gerar takeout: {e}")
        return jsonify({'erro': 'Erro ao gerar o arquivo de backup'}), 500
    # Note: We are not cleaning up the zip file immediately after request.
    # In production, we'd need a cron job or a proper temp file handling that deletes on close.

@user_bp.route('/delete_account', methods=['POST'])
@token_required
def delete_account(current_user):
    data = request.get_json()
    password = data.get('password')

    from werkzeug.security import check_password_hash
    if not password or not check_password_hash(current_user.password_hash, password):
        return jsonify({'erro': 'Senha incorreta'}), 401

    # Delete all files
    fotos = Foto.query.filter_by(user_id=current_user.id).all()
    audios = Audio.query.filter_by(user_id=current_user.id).all()

    for foto in fotos:
        full_path = os.path.join(current_app.root_path, foto.caminho_foto)
        if os.path.exists(full_path): os.remove(full_path)

    for audio in audios:
        full_path = os.path.join(current_app.root_path, audio.caminho_audio)
        if os.path.exists(full_path): os.remove(full_path)
        if audio.caminho_foto_audio:
            full_path_fa = os.path.join(current_app.root_path, audio.caminho_foto_audio)
            if os.path.exists(full_path_fa): os.remove(full_path_fa)

    # Delete Database Records
    # Audios are deleted via cascade in Foto relationship, but audios might exist without fotos?
    # The models say Audio has id_foto NOT NULL. So cascade should work for those.
    # But wait, Audio also has user_id.

    # Let's delete user, cascading should be set up on User -> Foto and User -> Audio if we want DB to handle it.
    # Currently User model doesn't have relationship to Foto/Audio defined.
    # So we must manually delete.

    for audio in audios:
        db.session.delete(audio)
    for foto in fotos:
        db.session.delete(foto)

    db.session.delete(current_user)
    db.session.commit()

    return jsonify({'mensagem': 'Conta e dados excluídos permanentemente.'})
