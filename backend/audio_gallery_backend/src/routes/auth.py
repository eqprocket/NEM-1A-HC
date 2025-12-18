from flask import Blueprint, request, jsonify, url_for, current_app, redirect
from werkzeug.security import check_password_hash, generate_password_hash
from flask_jwt_extended import create_access_token, jwt_required, get_jwt_identity, create_refresh_token
from src.extensions import db
from src.models import User
from authlib.integrations.flask_client import OAuth
import datetime

auth_bp = Blueprint('auth', __name__)
oauth = OAuth()

def get_google_oauth():
    if not oauth.registry.get('google'):
        oauth.register(
            name='google',
            client_id=current_app.config['GOOGLE_CLIENT_ID'],
            client_secret=current_app.config['GOOGLE_CLIENT_SECRET'],
            access_token_url='https://accounts.google.com/o/oauth2/token',
            access_token_params=None,
            authorize_url='https://accounts.google.com/o/oauth2/auth',
            authorize_params=None,
            api_base_url='https://www.googleapis.com/oauth2/v1/',
            userinfo_endpoint='https://openidconnect.googleapis.com/v1/userinfo',  # This is only for OpenID Connect compliant, may need custom fetch
            client_kwargs={'scope': 'openid email profile'},
        )
    return oauth.create_client('google')

@auth_bp.route('/register', methods=['POST'])
def register():
    data = request.get_json()
    username = data.get('username')
    email = data.get('email')
    password = data.get('password')

    if not username or not email or not password:
        return jsonify({'error': 'Missing required fields'}), 400

    if User.query.filter_by(username=username).first() or User.query.filter_by(email=email).first():
        return jsonify({'error': 'User already exists'}), 409

    new_user = User(
        username=username,
        email=email,
        password_hash=generate_password_hash(password)
    )
    db.session.add(new_user)
    db.session.commit()

    return jsonify({'message': 'User registered successfully'}), 201

@auth_bp.route('/login', methods=['POST'])
def login():
    data = request.get_json()
    username = data.get('username')
    password = data.get('password')

    user = User.query.filter_by(username=username).first()
    if not user or not user.password_hash or not check_password_hash(user.password_hash, password):
        return jsonify({'error': 'Invalid credentials'}), 401

    access_token = create_access_token(identity=str(user.id), additional_claims={"username": user.username})
    refresh_token = create_refresh_token(identity=str(user.id))

    # Update last login
    user.last_login = datetime.datetime.utcnow()
    db.session.commit()

    return jsonify(access_token=access_token, refresh_token=refresh_token, username=user.username, user_id=user.id), 200

@auth_bp.route('/google')
def google_login():
    google = get_google_oauth()
    redirect_uri = url_for('auth.google_auth', _external=True)
    return google.authorize_redirect(redirect_uri)

@auth_bp.route('/google/callback')
def google_auth():
    google = get_google_oauth()
    token = google.authorize_access_token()
    user_info = google.get('userinfo').json()

    if not user_info.get('email'):
         return jsonify({'error': 'Google authentication failed'}), 400

    user = User.query.filter_by(email=user_info['email']).first()
    if not user:
        # Create new user
        # Generate a unique username from email or name
        base_username = user_info['name'].replace(' ', '').lower()
        username = base_username
        counter = 1
        while User.query.filter_by(username=username).first():
            username = f"{base_username}{counter}"
            counter += 1

        user = User(
            username=username,
            email=user_info['email'],
            google_id=user_info['id']
        )
        db.session.add(user)
        db.session.commit()
    else:
        # Link google_id if not linked
        if not user.google_id:
            user.google_id = user_info['id']
            db.session.commit()

    access_token = create_access_token(identity=str(user.id), additional_claims={"username": user.username})
    refresh_token = create_refresh_token(identity=str(user.id))

    user.last_login = datetime.datetime.utcnow()
    db.session.commit()

    # In a real SPA, we'd probably redirect to a frontend route with the token in query params or cookie
    # For now, return JSON (or redirect to frontend handling)
    # return jsonify(access_token=access_token, username=user.username)

    # Redirect to frontend with token in query params (simplest for full page redirect)
    # Ideally use a secure cookie or a temporary code exchange, but for this task:
    frontend_url = "/" # Root serves the React App
    return redirect(f"{frontend_url}?token={access_token}&refresh_token={refresh_token}")

@auth_bp.route('/me', methods=['GET'])
@jwt_required()
def me():
    current_user_id = get_jwt_identity()
    user = User.query.get(current_user_id)
    return jsonify(user.to_dict()), 200
