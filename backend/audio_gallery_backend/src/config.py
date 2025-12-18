import os

class Config:
    # Use absolute paths for reliability
    BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__))) # audio_gallery_backend

    SECRET_KEY = os.environ.get('SECRET_KEY') or 'mude-esta-chave-secreta-para-algo-forte-e-unico-em-producao'
    SQLALCHEMY_DATABASE_URI = os.environ.get('DATABASE_URL') or \
        f"sqlite:///{os.path.join(os.path.dirname(__file__), 'database', 'app.db')}"
    SQLALCHEMY_TRACK_MODIFICATIONS = False

    JWT_SECRET_KEY = os.environ.get('JWT_SECRET_KEY') or 'super-secret-jwt-key'

    # Uploads - Place it in audio_gallery_backend/uploads
    UPLOAD_FOLDER = os.path.join(BASE_DIR, 'uploads')

    # OAuth
    GOOGLE_CLIENT_ID = os.environ.get('GOOGLE_CLIENT_ID')
    GOOGLE_CLIENT_SECRET = os.environ.get('GOOGLE_CLIENT_SECRET')
