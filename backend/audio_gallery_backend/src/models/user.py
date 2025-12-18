from src.extensions import db
import datetime

class User(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    username = db.Column(db.String(80), unique=True, nullable=False)
    email = db.Column(db.String(120), unique=True, nullable=False)
    password_hash = db.Column(db.String(255), nullable=False)

    # Quota management (in bytes)
    quota_limit = db.Column(db.BigInteger, default=1073741824) # 1GB
    quota_used = db.Column(db.BigInteger, default=0)

    # Takeout management
    last_takeout = db.Column(db.DateTime, nullable=True)

    # Gallery Privacy
    gallery_password_hash = db.Column(db.String(255), nullable=True)

    created_at = db.Column(db.DateTime, default=datetime.datetime.utcnow)

    def __repr__(self):
        return f'<User {self.username}>'

    def to_dict(self):
        return {
            'id': self.id,
            'username': self.username,
            'email': self.email,
            'quota_limit': self.quota_limit,
            'quota_used': self.quota_used,
            'last_takeout': self.last_takeout.isoformat() if self.last_takeout else None,
            'has_gallery_password': self.gallery_password_hash is not None
        }
