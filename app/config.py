import os
from pathlib import Path

BASE_DIR = Path(__file__).resolve().parent.parent
UPLOAD_DIR = BASE_DIR / 'uploads'
OUTPUT_DIR = BASE_DIR / 'outputs'
TEMP_DIR = BASE_DIR / 'temp'
VOICE_PROFILE_DIR = BASE_DIR / 'voice_profiles'
VOICE_PROFILE_DB = VOICE_PROFILE_DIR / 'profiles.json'
DONATION_BILL_DIR = BASE_DIR / 'donation_bills'
VOICE_CLONE_ENGINE_COMMAND = os.getenv('VOICE_CLONE_ENGINE_COMMAND', '').strip()
XTTS_VENV_PYTHON = BASE_DIR / '.venv-xtts' / 'Scripts' / 'python.exe'
XTTS_RUNNER = BASE_DIR / 'scripts' / 'xtts_clone_runner.py'
if not VOICE_CLONE_ENGINE_COMMAND and XTTS_VENV_PYTHON.exists() and XTTS_RUNNER.exists():
    VOICE_CLONE_ENGINE_COMMAND = f'set PYTHONIOENCODING=utf-8&& "{XTTS_VENV_PYTHON}" "{XTTS_RUNNER}" --text "{{text}}" --sample "{{sample}}" --output "{{output}}" --language en'
TEMPLATE_DIR = BASE_DIR / 'templates'
STATIC_DIR = BASE_DIR / 'static'
FRONTEND_DIST_DIR = BASE_DIR / 'frontend' / 'dist'

ALLOWED_EXTENSIONS = {
    '.mp3', '.wav', '.m4a', '.aac', '.flac', '.ogg', '.webm', '.mp4', '.mov', '.mkv'
}
MAX_FILE_SIZE_MB = 500
DEFAULT_MODEL = 'small'

UPLOAD_DIR.mkdir(parents=True, exist_ok=True)
OUTPUT_DIR.mkdir(parents=True, exist_ok=True)
TEMP_DIR.mkdir(parents=True, exist_ok=True)
VOICE_PROFILE_DIR.mkdir(parents=True, exist_ok=True)
DONATION_BILL_DIR.mkdir(parents=True, exist_ok=True)
