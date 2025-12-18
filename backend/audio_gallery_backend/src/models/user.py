from src.extensions import db
from datetime import datetime

class User(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    username = db.Column(db.String(80), unique=True, nullable=False)
    email = db.Column(db.String(120), unique=True, nullable=False)
    password_hash = db.Column(db.String(128), nullable=True) # Nullable for OAuth users
    google_id = db.Column(db.String(100), unique=True, nullable=True)

    # Quota management
    storage_usage = db.Column(db.BigInteger, default=0) # In bytes
    last_takeout_date = db.Column(db.DateTime, nullable=True)

    # Relationships
    fotos = db.relationship('Foto', backref='user', lazy=True, cascade='all, delete-orphan')

    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    last_login = db.Column(db.DateTime, default=datetime.utcnow)

    def __repr__(self):
        return f'<User {self.username}>'

    def to_dict(self):
        return {
            'id': self.id,
            'username': self.username,
            'email': self.email,
            'storage_usage': self.storage_usage,
            'last_takeout_date': self.last_takeout_date.isoformat() if self.last_takeout_date else None
        }

    def can_upload(self, file_size):
        # 1GB limit = 1 * 1024 * 1024 * 1024 bytes
        return (self.storage_usage + file_size) <= (1024 * 1024 * 1024)
