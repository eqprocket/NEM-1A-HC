from flask import Blueprint, request, jsonify
from src.extensions import db
from src.models import Community, User, CommunityMember
from flask_jwt_extended import jwt_required, get_jwt_identity
import uuid

community_bp = Blueprint('community', __name__)

@community_bp.route('/', methods=['POST'])
@jwt_required()
def create_community():
    current_user_id = get_jwt_identity()
    data = request.get_json()
    name = data.get('name')
    if not name: return jsonify({'error': 'Name is required'}), 400

    community = Community(name=name, description=data.get('description'), owner_id=current_user_id)
    # Add owner as member
    user = User.query.get(current_user_id)
    community.members.append(user)

    db.session.add(community)
    db.session.commit()

    return jsonify(community.to_dict()), 201

@community_bp.route('/join/<invite_code>', methods=['POST'])
@jwt_required()
def join_community(invite_code):
    current_user_id = get_jwt_identity()
    community = Community.query.filter_by(invite_code=invite_code).first_or_404()
    user = User.query.get(current_user_id)

    if user in community.members:
        return jsonify({'message': 'Already a member'}), 200

    community.members.append(user)
    db.session.commit()

    return jsonify({'message': f'Joined community {community.name}'})

@community_bp.route('/', methods=['GET'])
@jwt_required()
def list_communities():
    current_user_id = get_jwt_identity()
    user = User.query.get(current_user_id)
    return jsonify([c.to_dict() for c in user.communities])

@community_bp.route('/<community_id>/regenerate_invite', methods=['POST'])
@jwt_required()
def regenerate_invite(community_id):
    current_user_id = get_jwt_identity()
    community = Community.query.filter_by(id=community_id, owner_id=current_user_id).first_or_404()

    community.invite_code = str(uuid.uuid4())
    db.session.commit()

    return jsonify({'invite_code': community.invite_code})
