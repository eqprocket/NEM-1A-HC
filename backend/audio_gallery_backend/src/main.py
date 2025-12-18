import os
import sys
import logging
from flask import Flask, send_from_directory, request, jsonify
from flask_cors import CORS
from src.extensions import db, migrate, jwt
from src.config import Config

# Adiciona o diretório pai ao path
sys.path.insert(0, os.path.dirname(os.path.dirname(__file__)))

# Import Blueprints (we will need to refactor routes too)
# from src.routes.gallery import gallery_bp
# from src.routes.auth import auth_bp

logging.basicConfig(level=logging.INFO)

def create_app(config_class=Config):
    app = Flask(__name__)
    app.config.from_object(config_class)

    # Configurações dinâmicas de caminhos (para garantir que funcionem em diferentes ambientes)
    # Frontend Dist
    STATIC_FOLDER = os.path.join(
        os.path.dirname(os.path.dirname(os.path.dirname(os.path.dirname(__file__)))),
        'frontend',
        'audio-gallery-frontend',
        'dist'
    )
    app.static_folder = STATIC_FOLDER

    # Uploads folder setup
    os.makedirs(app.config['UPLOAD_FOLDER'], exist_ok=True)
    os.makedirs(os.path.join(app.config['UPLOAD_FOLDER'], 'fotos'), exist_ok=True)
    os.makedirs(os.path.join(app.config['UPLOAD_FOLDER'], 'audios'), exist_ok=True) # Assuming audio folder needed

    # Initialize Extensions
    db.init_app(app)
    migrate.init_app(app, db)
    jwt.init_app(app)
    CORS(app, resources={r"/api/*": {"origins": "*"}})

    # Import models explicitly to ensure they are registered with SQLAlchemy
    from src.models import User, Foto, Audio, ThemeSetting

    # Register Blueprints
    from src.routes.gallery import gallery_bp
    from src.routes.auth import auth_bp
    from src.routes.share import share_bp
    from src.routes.community import community_bp
    app.register_blueprint(gallery_bp, url_prefix='/api')
    app.register_blueprint(auth_bp, url_prefix='/api/auth')
    app.register_blueprint(share_bp, url_prefix='/api/share')
    app.register_blueprint(community_bp, url_prefix='/api/community')

    # Database Auto-Init (for development convenience)
    with app.app_context():
        # Ensure DB tables exist
        db.create_all()

    # Serve Frontend
    @app.route('/', defaults={'path': ''})
    @app.route('/<path:path>')
    def serve(path):
        if path != "" and os.path.exists(os.path.join(app.static_folder, path)):
            return send_from_directory(app.static_folder, path)
        else:
            index_html_path = os.path.join(app.static_folder, 'index.html')
            if not os.path.exists(index_html_path):
                 return "Arquivo index.html não encontrado. Por favor, execute o build do frontend.", 404
            return send_from_directory(app.static_folder, 'index.html')

    @app.errorhandler(404)
    def not_found(e):
        if request.path.startswith('/api/'):
            return jsonify(error='Recurso não encontrado'), 404
        return serve('index.html')

    return app

app = create_app()

if __name__ == '__main__':
    app.run(host='0.0.0.0', port=5000, debug=True)
