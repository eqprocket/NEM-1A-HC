import os
import sys
from datetime import datetime, timedelta

# Add src to path
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from src.main import create_app
from src.extensions import db
from src.models import User, Foto

app = create_app()

def delete_file_from_disk(file_path_relative):
    if not file_path_relative: return
    try:
        full_path = os.path.join(app.config['UPLOAD_FOLDER'], file_path_relative)
        if os.path.exists(full_path):
            os.remove(full_path)
            print(f"Deleted {full_path}")
    except Exception as e:
        print(f"Error deleting {file_path_relative}: {e}")

def cleanup():
    with app.app_context():
        limit_date = datetime.utcnow() - timedelta(days=6*30) # Approx 6 months
        inactive_users = User.query.filter(User.last_login < limit_date).all()

        print(f"Found {len(inactive_users)} inactive users.")

        for user in inactive_users:
            print(f"Deleting user {user.username} (last login: {user.last_login})")

            # Delete files
            fotos = Foto.query.filter_by(user_id=user.id).all()
            for foto in fotos:
                delete_file_from_disk(foto.caminho_foto)
                for audio in foto.audios:
                    delete_file_from_disk(audio.caminho_audio)
                    delete_file_from_disk(audio.caminho_foto_audio)

            db.session.delete(user)

        db.session.commit()
        print("Cleanup complete.")

if __name__ == '__main__':
    cleanup()
