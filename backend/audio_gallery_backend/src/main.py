import os
import sys
import logging

# Adiciona o diretório pai ao path para permitir imports como 'from src...'
sys.path.insert(0, os.path.dirname(os.path.dirname(__file__)))

from flask import Flask, send_from_directory, request, jsonify
from flask_cors import CORS
from src.extensions import db
from src.routes.gallery import gallery_bp
from src.routes.auth import auth_bp
from src.routes.user import user_bp
from flask_migrate import Migrate

logging.basicConfig(level=logging.INFO)

STATIC_FOLDER = os.path.join(
    os.path.dirname(os.path.dirname(os.path.dirname(os.path.dirname(__file__)))),
    'frontend',
    'audio-gallery-frontend',
    'dist'
)

logging.info(f"Tentando servir ficheiros estáticos da pasta: {STATIC_FOLDER}")

if not os.path.exists(STATIC_FOLDER):
    logging.warning("PASTA DE BUILD DO FRONTEND ('dist') NÃO ENCONTRADA.")

app = Flask(__name__, static_folder=STATIC_FOLDER)
app.config['SECRET_KEY'] = 'mude-esta-chave-secreta-para-algo-forte-e-unico-em-producao'

CORS(app, resources={r"/api/*": {"origins": "*"}})

app.register_blueprint(gallery_bp, url_prefix='/api')
app.register_blueprint(auth_bp, url_prefix='/api/auth')
app.register_blueprint(user_bp, url_prefix='/api/user')

app.config['SQLALCHEMY_DATABASE_URI'] = f"sqlite:///{os.path.join(os.path.dirname(__file__), 'database', 'app.db')}"
app.config['SQLALCHEMY_TRACK_MODIFICATIONS'] = False
os.makedirs(os.path.join(os.path.dirname(__file__), 'database'), exist_ok=True)

db.init_app(app)
migrate = Migrate(app, db)

with app.app_context():
    # In development, we can create tables if not exist.
    # Since we changed models significantly and likely don't have migration scripts for this specific change in this env:
    db.create_all()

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

if __name__ == '__main__':
    app.run(host='0.0.0.0', port=5000, debug=False)
