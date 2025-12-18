import uuid
import json
from src.extensions import db
from datetime import datetime

class Foto(db.Model):
    id = db.Column(db.String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    nome = db.Column(db.String(100), nullable=False)
    caminho_foto = db.Column(db.String(255), nullable=False)
    crop_data = db.Column(db.Text, nullable=True)
    size_bytes = db.Column(db.Integer, default=0)

    # Multi-tenancy
    user_id = db.Column(db.Integer, db.ForeignKey('user.id'), nullable=False)

    audios = db.relationship('Audio', backref='foto', lazy=True, cascade='all, delete-orphan')
    created_at = db.Column(db.DateTime, default=datetime.utcnow)

    def to_dict(self):
        return {
            'id': self.id,
            'nome': self.nome,
            'caminho_foto': self.caminho_foto,
            'crop_data': json.loads(self.crop_data) if self.crop_data else None,
            'size_bytes': self.size_bytes,
            'user_id': self.user_id,
            'audios': [audio.to_dict() for audio in self.audios]
        }

class Audio(db.Model):
    id = db.Column(db.String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    id_foto = db.Column(db.String(36), db.ForeignKey('foto.id'), nullable=False)
    nome_audio = db.Column(db.String(100), nullable=False)
    caminho_audio = db.Column(db.String(255), nullable=False)
    descricao = db.Column(db.Text, nullable=True)
    caminho_foto_audio = db.Column(db.String(255), nullable=True)
    crop_data = db.Column(db.Text, nullable=True)
    size_bytes = db.Column(db.Integer, default=0)

    # Although linked to Foto, having user_id helps with queries, but normalized form via Foto is usually enough.
    # However, for simplicity in "Get all audios for user", we might want it or just join.
    # Let's stick to Foto ownership.

    created_at = db.Column(db.DateTime, default=datetime.utcnow)

    def to_dict(self):
        return {
            'id': self.id,
            'id_foto': self.id_foto,
            'nome_audio': self.nome_audio,
            'caminho_audio': self.caminho_audio,
            'descricao': self.descricao,
            'caminho_foto_audio': self.caminho_foto_audio,
            'crop_data': json.loads(self.crop_data) if self.crop_data else None,
            'size_bytes': self.size_bytes
        }

class ThemeSetting(db.Model):
    # This might be global or per user. Assuming per user for "refactor".
    # But for now, keeping it simple as it was, but it's likely global in the prototype.
    # If we want multi-tenancy, theme should probably be part of User or a separate UserSettings model.
    # I'll leave it as global for now unless instructions say otherwise, but "Multi-tenancy" usually implies per user customization.
    # Let's link it to user if possible.

    key = db.Column(db.String(50), primary_key=True)
    value = db.Column(db.String(100), nullable=True)

    # If we change this to be user specific, we need composite key.
    # user_id = db.Column(db.Integer, db.ForeignKey('user.id'), primary_key=True)

    # Given the instructions, I'll keep it as is for system-wide defaults, or maybe just unused for now.

    def to_dict(self):
        return { self.key: self.value }
