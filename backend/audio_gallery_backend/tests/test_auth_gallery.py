import unittest
import json
from src.main import create_app
from src.extensions import db
from src.models import User
from src.config import Config

class TestConfig(Config):
    TESTING = True
    SQLALCHEMY_DATABASE_URI = 'sqlite:///:memory:'
    WTF_CSRF_ENABLED = False

class AuthTestCase(unittest.TestCase):
    def setUp(self):
        self.app = create_app(TestConfig)
        self.client = self.app.test_client()
        self.app_context = self.app.app_context()
        self.app_context.push()
        db.create_all()

    def tearDown(self):
        db.session.remove()
        db.drop_all()
        self.app_context.pop()

    def test_register_and_login(self):
        # Register
        res = self.client.post('/api/auth/register', json={
            'username': 'testuser',
            'email': 'test@example.com',
            'password': 'password123'
        })
        self.assertEqual(res.status_code, 201)

        # Login
        res = self.client.post('/api/auth/login', json={
            'username': 'testuser',
            'password': 'password123'
        })
        self.assertEqual(res.status_code, 200)
        data = json.loads(res.data)
        self.assertIn('access_token', data)
        return data['access_token']

    def test_quota_limit(self):
        token = self.test_register_and_login()

        # Simulate small upload
        headers = {'Authorization': f'Bearer {token}'}
        data = {
            'nome': 'test_photo',
            'foto': (io.BytesIO(b"A" * 1024), 'test.jpg') # 1KB
        }
        res = self.client.post('/api/fotos', data=data, headers=headers, content_type='multipart/form-data')
        self.assertEqual(res.status_code, 201)

        # Check usage
        user = User.query.filter_by(username='testuser').first()
        self.assertEqual(user.storage_usage, 1024)

        # Simulate large upload exceeding quota (manually adjust quota for test or try huge file)
        # Instead of 1GB file, let's artificially set usage
        user.storage_usage = (1024 * 1024 * 1024) - 500 # 500 bytes left
        db.session.commit()

        data2 = {
            'nome': 'big_photo',
            'foto': (io.BytesIO(b"A" * 1000), 'big.jpg') # 1000 bytes > 500 bytes left
        }
        res = self.client.post('/api/fotos', data=data2, headers=headers, content_type='multipart/form-data')
        self.assertEqual(res.status_code, 403)
        self.assertIn('quota exceeded', json.loads(res.data)['erro'])

import io
if __name__ == '__main__':
    unittest.main()
