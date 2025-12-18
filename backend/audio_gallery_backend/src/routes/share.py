from flask import Blueprint, request, jsonify, current_app
from src.extensions import db
from src.models import ShareLink, User, Foto
from flask_jwt_extended import jwt_required, get_jwt_identity
from werkzeug.security import generate_password_hash, check_password_hash
import datetime

share_bp = Blueprint('share', __name__)

@share_bp.route('/generate', methods=['POST'])
@jwt_required()
def generate_link():
    current_user_id = get_jwt_identity()
    data = request.get_json()

    link_type = data.get('type', 'public') # public, temporary, password
    password = data.get('password')
    expires_in_hours = data.get('expires_in_hours')

    link = ShareLink(user_id=current_user_id, type=link_type)

    if link_type == 'password':
        if not password:
            return jsonify({'error': 'Password required for password-protected link'}), 400
        link.password_hash = generate_password_hash(password)

    if link_type == 'temporary':
        if not expires_in_hours:
             return jsonify({'error': 'Expiration time required for temporary link'}), 400
        link.expires_at = datetime.datetime.utcnow() + datetime.timedelta(hours=int(expires_in_hours))

    db.session.add(link)
    db.session.commit()

    return jsonify(link.to_dict()), 201

@share_bp.route('/access/<link_id>', methods=['POST'])
def access_link(link_id):
    link = ShareLink.query.get_or_404(link_id)

    if not link.is_valid():
        return jsonify({'error': 'Link expired'}), 410

    if link.type == 'password':
        data = request.get_json()
        password = data.get('password') if data else None
        if not password or not check_password_hash(link.password_hash, password):
             return jsonify({'error': 'Invalid password', 'requires_password': True}), 401

    # Return user's gallery content
    # This endpoint allows viewing the gallery via the share link

    # Optional: Pagination
    page = request.args.get('page', 1, type=int)
    per_page = request.args.get('per_page', 20, type=int)

    pagination = Foto.query.filter_by(user_id=link.user_id).order_by(Foto.created_at.desc()).paginate(page=page, per_page=per_page, error_out=False)

    return jsonify({
        'owner_username': link.user_id, # Should fetch username ideally
        'fotos': [foto.to_dict() for foto in pagination.items],
        'total_pages': pagination.pages
    })
