# MediaAI Studio

MediaAI Studio is a local FastAPI web app for AI-powered media workflows:

- Text to speech with multiple Edge Neural voices.
- Speech/video to text transcription with Faster Whisper.
- Voice clone workflow from public Google Drive audio/video samples.
- Donation page with QR image and bill upload.
- React + TypeScript + Vite frontend with separate routes for each feature.
- Legacy FastAPI/Jinja UI fallback when the React production build is not present.

## Features

### Text to Speech

- Generate MP3 audio from text.
- Choose voices by language and style.
- Adjust rate, pitch, and volume.
- Download generated audio.

### Speech to Text

- Upload audio or video files.
- Convert media to WAV automatically with FFmpeg.
- Transcribe with Faster Whisper.
- Download `.txt` and `.srt` transcript files.

### Voice Clone

- Paste a public Google Drive folder or file link containing voice samples.
- Store each cloned voice profile with a memorable display name, source URL, local sample path, and cached speaker WAV path.
- Download and prepare voice samples with `gdown`.
- Generate voice-cloned audio with a local XTTS engine when configured.
- Falls back to normal Edge TTS if no clone engine is available, with a warning in the UI.

### Donate Page

- Shows donation information and QR image.
- Lets users upload a donation bill image.
- Stores uploaded bills locally.

## Requirements

Install these system dependencies before running the app:

- Python 3.10 or newer for the main app.
- FFmpeg available in PATH.
- Node.js 20 or newer for the React/Vite frontend.
- NVIDIA GPU with CUDA is optional, only for faster local XTTS voice cloning.

Check FFmpeg:

```bash
ffmpeg -version
```

## Quick Start

### 1. Create and activate a virtual environment

Windows PowerShell:

```powershell
python -m venv .venv
.\.venv\Scripts\Activate.ps1
```

macOS/Linux:

```bash
python -m venv .venv
source .venv/bin/activate
```

### 2. Install all Python libraries from `requirements.txt`

Run this from the project root:

```bash
pip install --upgrade pip
pip install -r requirements.txt
```

This installs the required libraries for the web app, TTS, transcription, Google Drive download support, and the optional Coqui XTTS package list.

If Coqui XTTS fails to install on your Python version or OS, use the separate XTTS environment setup below. The main app can still run without local XTTS; voice clone generation will fall back to Edge TTS.

### 3. Install frontend dependencies

Run this from the project root:

```bash
cd frontend
npm install
cd ..
```

### 4. Run the app in development

Start FastAPI:

```bash
python run.py
```

In a second terminal, start the React dev server:

```bash
cd frontend
npm run dev
```

Open the React app in your browser:

```text
http://127.0.0.1:5173
```

The Vite dev server proxies `/api`, `/health`, `/outputs`, `/static`, `/download`, and `/stream` to FastAPI at `http://127.0.0.1:8000`. Keep FastAPI running while using Vite; static assets such as the QR image at `/static/images/qrcuatoi-cropped.jpg` are served by the backend.

### 5. Build frontend for production

```bash
cd frontend
npm run build
cd ..
```

After `frontend/dist` exists, FastAPI serves the React production build directly:

```bash
python run.py
```

Open:

```text
http://127.0.0.1:8000
```

If `frontend/dist` is missing, FastAPI falls back to the legacy Jinja UI.

## How to Use the App

After the backend and frontend are running, open the app and use the tabs at the top.

### Text to Speech (`/tts`)

1. Paste or type text into the text box.
2. Choose the language and voice.
3. Optionally describe the reading style, then adjust rate, pitch, and volume.
4. Click **Bắt đầu rặn chữ**.
5. Play the generated audio in the browser or download the MP3.

### Speech to Text (`/stt`)

1. Upload or drag/drop an audio or video file.
2. Choose the Whisper model, language mode, task, and device.
3. Click **Bắt đầu gỡ băng**.
4. Copy the transcript or download `.txt` / `.srt` files.

### Voice Clone (`/voice-clone`)

1. Paste a public Google Drive folder/file link containing voice samples.
2. Click **Clone thử giọng này** to download and prepare the sample.
3. If the result is good, enter a memorable name and notes, then click **Lưu giọng này để dùng lại**.
4. Later, choose a saved voice from **Chọn giọng đã lưu**.
5. Enter the text, choose a voice style, and generate audio with the cloned voice.

If local sample files are missing, the backend reuses the saved `drive_url` to prepare the profile again. If the XTTS engine is not available, generation falls back to Edge TTS.

### Donate (`/donate`)

1. Scan the QR image shown on the donate page.
2. Optionally write a message.
3. Upload a bill image (`.jpg`, `.jpeg`, `.png`, `.webp`, max 5 MB).
4. Click **Xác nhận cúng dường**.

### Static Assets and QR Image

The QR image is stored at:

```text
static/images/qrcuatoi-cropped.jpg
```

In development, keep FastAPI running while using Vite because `/static` is proxied to the backend. In production, FastAPI serves both the React build and `/static` assets.

## Routes

- `/` — landing page with feature choices.
- `/tts` — text to speech.
- `/stt` — speech/video to text.
- `/voice-clone` — voice clone workflow.
- `/donate` — donation page.
- `/health` — app health check.

## Optional: Local XTTS Voice Clone Engine

For the best local voice clone performance on Windows, use a dedicated Python 3.10 environment for Coqui XTTS instead of mixing it into the main app environment.

### 1. Create the XTTS environment

Windows PowerShell:

```powershell
py -3.10 -m venv .venv-xtts
.\.venv-xtts\Scripts\python.exe -m pip install --upgrade pip setuptools wheel
```

### 2. Install Coqui XTTS dependencies

CPU-compatible install:

```powershell
.\.venv-xtts\Scripts\python.exe -m pip install TTS==0.22.0 transformers==4.40.2 tokenizers==0.19.1 networkx==2.8.8
```

For NVIDIA CUDA acceleration, install PyTorch CUDA wheels first, then the XTTS dependencies:

```powershell
.\.venv-xtts\Scripts\python.exe -m pip install torch==2.1.2+cu121 torchaudio==2.1.2+cu121 --index-url https://download.pytorch.org/whl/cu121
.\.venv-xtts\Scripts\python.exe -m pip install TTS==0.22.0 transformers==4.40.2 tokenizers==0.19.1 networkx==2.8.8
```

### 3. Verify XTTS imports

```powershell
.\.venv-xtts\Scripts\python.exe -c "from TTS.api import TTS; import torch; print('TTS_OK', torch.cuda.is_available())"
```

If `.venv-xtts` exists, the app automatically uses `scripts/xtts_clone_runner.py` and the persistent XTTS worker for voice clone generation.

## Google Drive Voice Sample Rules

Voice Clone accepts public Google Drive links such as:

- Public folder links.
- Public file links.
- Direct `open?id=...` or `uc?id=...` links.

The Drive file or folder must be shared as public or `Anyone with the link`.

Supported sample file types include:

```text
.mp3, .mp4, .wav, .m4a, .ogg, .webm, .flac, .mkv, .avi
```

## Project Structure

```text
transcribe_webapp/
├── app/
│   ├── config.py
│   ├── main.py
│   ├── transcriber.py
│   ├── tts_service.py
│   ├── utils.py
│   ├── voice_clone_service.py
│   └── xtts_worker_client.py
├── scripts/
│   ├── xtts_clone_runner.py
│   └── xtts_worker.py
├── frontend/
│   ├── src/
│   ├── package.json
│   └── vite.config.ts
├── static/
│   ├── app.js
│   ├── styles.css
│   └── images/
├── templates/
│   └── index.html
├── outputs/
├── uploads/
├── temp/
├── voice_profiles/
├── donation_bills/
├── requirements.txt
├── run.py
└── README.md
```

## Data Entities

The current app uses JSON-backed storage and is ready to move to a real database later.

### VoiceCloneProfileEntity

Stores the voice clone profile data:

- `id` — profile identifier.
- `display_name` / `name` — memorable name shown in the UI.
- `drive_url` — original public Google Drive source link.
- `drive_source_type` and `drive_source_id` — parsed Drive source metadata.
- `local_dir` — local profile folder.
- `sample_path` — selected source sample file path.
- `speaker_wav_path` — cached normalized speaker WAV path for faster generation.
- `notes`, `status`, `sample_count`, `temporary`, `created_at`, `updated_at`.

## Generated Files

The app creates runtime files in these folders:

- `outputs/` — generated MP3/WAV/TXT/SRT files.
- `uploads/` — temporary or uploaded input files.
- `temp/` — temporary conversion files.
- `voice_profiles/` — downloaded voice samples and voice profile metadata.
- `donation_bills/` — uploaded donation bill images.

These folders are ignored by git because they contain user-generated data.

## Verification Commands

Run these checks after setup or after editing code:

```bash
python -m compileall app run.py scripts/xtts_clone_runner.py scripts/xtts_worker.py
python -c "from app.main import app; print('APP_OK')"
```

Frontend checks:

```bash
cd frontend
npm run typecheck
npm run build
```

## Troubleshooting

### FFmpeg is missing

Install FFmpeg and make sure `ffmpeg` is available in PATH. The STT and voice sample preparation flows need FFmpeg for media conversion.

### Google Drive download fails

Make sure the Drive folder or file is public. The app uses `gdown`, so private or restricted links cannot be downloaded.

### Coqui XTTS installation fails

Use Python 3.10 and install Microsoft Visual C++ Build Tools on Windows. If XTTS is still not available, the main app will continue to work and voice clone generation will use the Edge TTS fallback.

### XTTS is slow

The app includes a persistent XTTS worker that keeps the model loaded. The first request is slower because the model has to load; later requests are much faster. A CUDA-capable NVIDIA GPU improves generation speed.

## Notes

- XTTS v2 does not support a native `vi` language code, so the local XTTS runner uses `en` for compatibility.
- The app is designed for local use. Do not expose it publicly without adding authentication, upload limits, and production storage/security controls.
