import uuid
from src.extensions import db
from datetime import datetime, timedelta

class ShareLink(db.Model):
    id = db.Column(db.String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    user_id = db.Column(db.Integer, db.ForeignKey('user.id'), nullable=False)

    # Target (could be individual photo or entire gallery)
    # For now, let's assume it shares the user's gallery or a specific album (if we had albums).
    # Instructions say "Public Link", "Temporary Link".
    # Let's support sharing the whole profile/gallery.

    type = db.Column(db.String(20), nullable=False) # 'public', 'temporary', 'password'
    password_hash = db.Column(db.String(128), nullable=True)
    expires_at = db.Column(db.DateTime, nullable=True)

    created_at = db.Column(db.DateTime, default=datetime.utcnow)

    def is_valid(self):
        if self.expires_at and datetime.utcnow() > self.expires_at:
            return False
        return True

    def to_dict(self):
        return {
            'id': self.id,
            'type': self.type,
            'expires_at': self.expires_at.isoformat() if self.expires_at else None,
            'url': f"/share/{self.id}" # Frontend route
        }
