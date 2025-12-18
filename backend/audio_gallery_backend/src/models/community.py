import uuid
from src.extensions import db
from datetime import datetime

class Community(db.Model):
    id = db.Column(db.String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    name = db.Column(db.String(100), nullable=False)
    description = db.Column(db.Text, nullable=True)
    owner_id = db.Column(db.Integer, db.ForeignKey('user.id'), nullable=False)
    invite_code = db.Column(db.String(36), unique=True, default=lambda: str(uuid.uuid4()))

    created_at = db.Column(db.DateTime, default=datetime.utcnow)

    members = db.relationship('User', secondary='community_member', backref='communities')

    def to_dict(self):
        return {
            'id': self.id,
            'name': self.name,
            'description': self.description,
            'owner_id': self.owner_id,
            'invite_code': self.invite_code,
            'member_count': len(self.members)
        }

class CommunityMember(db.Model):
    user_id = db.Column(db.Integer, db.ForeignKey('user.id'), primary_key=True)
    community_id = db.Column(db.String(36), db.ForeignKey('community.id'), primary_key=True)
    joined_at = db.Column(db.DateTime, default=datetime.utcnow)
