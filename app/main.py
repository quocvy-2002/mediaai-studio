import os
import uuid
from pathlib import Path

from fastapi import FastAPI, File, Form, HTTPException, Request, UploadFile
from fastapi.responses import FileResponse, JSONResponse
from fastapi.staticfiles import StaticFiles
from fastapi.templating import Jinja2Templates

from app.config import ALLOWED_EXTENSIONS, DEFAULT_MODEL, DONATION_BILL_DIR, FRONTEND_DIST_DIR, MAX_FILE_SIZE_MB, OUTPUT_DIR, STATIC_DIR, TEMP_DIR, TEMPLATE_DIR
from app.transcriber import whisper_service
from app.tts_service import VOICE_LIST, get_voices_by_lang, synthesize_tts
from app.utils import check_ffmpeg_available, format_timestamp, normalize_media_to_wav
from app.voice_clone_service import voice_clone_service
from app.xtts_worker_client import xtts_worker_client

app = FastAPI(title="MediaAI Studio")
app.mount("/static", StaticFiles(directory=STATIC_DIR), name="static")
app.mount("/outputs", StaticFiles(directory=OUTPUT_DIR), name="outputs")
if (FRONTEND_DIST_DIR / "assets").exists():
    app.mount("/assets", StaticFiles(directory=FRONTEND_DIST_DIR / "assets"), name="frontend-assets")
templates = Jinja2Templates(directory=str(TEMPLATE_DIR))


@app.on_event("shutdown")
def shutdown_xtts_worker():
    xtts_worker_client.shutdown()


def render_index(request: Request, active_tab: str = "tts"):
    react_index = FRONTEND_DIST_DIR / "index.html"
    if react_index.exists():
        return FileResponse(react_index)
    return templates.TemplateResponse(
        "index.html",
        {
            "request": request,
            "default_model": DEFAULT_MODEL,
            "max_file_size_mb": MAX_FILE_SIZE_MB,
            "active_tab": active_tab,
        },
    )


@app.get("/")
async def index(request: Request):
    return render_index(request, "home")


@app.get("/tts")
async def tts_page(request: Request):
    return render_index(request, "tts")


@app.get("/stt")
async def stt_page(request: Request):
    return render_index(request, "stt")


@app.get("/voice-clone")
async def voice_clone_page(request: Request):
    return render_index(request, "clone")


@app.get("/donate")
async def donate_page(request: Request):
    return render_index(request, "donate")


@app.get("/health")
async def health():
    return {"status": "ok", "service": "MediaAI Studio", "ffmpeg_available": check_ffmpeg_available()}


@app.get("/api/tts/voices")
async def get_voices(lang: str = None):
    voices = get_voices_by_lang(lang)
    return {"voices": voices}


@app.post("/api/tts")
async def tts_generate(
    text: str = Form(...),
    voice: str = Form("vi-VN-HoaiMyNeural"),
    rate: str = Form("+0%"),
    pitch: str = Form("+0Hz"),
    volume: str = Form("+0%"),
    style: str = Form(""),
):
    text = text.strip() if text else ""
    style = style.strip() if style else ""
    if not text:
        raise HTTPException(status_code=400, detail="Text không được để trống")
    if len(text) > 10000:
        raise HTTPException(status_code=400, detail="Text quá dài (tối đa 10.000 ký tự)")
    if len(style) > 300:
        raise HTTPException(status_code=400, detail="Phong cách đọc tối đa 300 ký tự")
    if voice not in {item["id"] for item in VOICE_LIST}:
        raise HTTPException(status_code=400, detail="Giọng đọc không hợp lệ")

    try:
        result = await synthesize_tts(
            text=text,
            voice_id=voice,
            rate=rate,
            pitch=pitch,
            volume=volume,
            output_dir=str(OUTPUT_DIR),
            style=style,
        )
    except Exception as exc:
        raise HTTPException(status_code=500, detail=f"Lỗi TTS: {str(exc)}") from exc

    filename = result["filename"]
    return {
        "success": True,
        "stream_url": f"/outputs/{filename}",
        "download_url": f"/outputs/{filename}",
        "filename": filename,
        "file_size_kb": result["file_size_kb"],
        "char_count": result["char_count"],
        "voice": result["voice"],
        "requested_voice": result.get("requested_voice", result["voice"]),
        "fallback_used": result.get("fallback_used", False),
        "style": result["style"],
    }


@app.post("/api/donations/submit")
async def submit_donation(
    message: str = Form(""),
    bill: UploadFile = File(None),
):
    saved_bill = None
    if bill and bill.filename:
        ext = Path(bill.filename).suffix.lower()
        if ext not in {".jpg", ".jpeg", ".png", ".webp"}:
            raise HTTPException(status_code=400, detail="Bill chỉ hỗ trợ JPG, PNG hoặc WebP")
        content = await bill.read()
        if len(content) > 5 * 1024 * 1024:
            raise HTTPException(status_code=413, detail="Ảnh bill tối đa 5 MB")
        saved_bill = f"bill_{uuid.uuid4().hex[:10]}{ext}"
        (DONATION_BILL_DIR / saved_bill).write_bytes(content)
        await bill.close()

    return {
        "success": True,
        "message": "Cảm ơn sếp đã cúng dường, AD đã nhận bill và sẽ check sớm!",
        "bill": saved_bill,
    }


@app.get("/api/voice-clone/profiles")
async def list_voice_clone_profiles(saved_only: bool = False):
    profiles = voice_clone_service.list_saved_profiles() if saved_only else voice_clone_service.list_profiles()
    return {"profiles": profiles}


@app.post("/api/voice-clone/profiles")
async def create_voice_clone_profile(
    name: str = Form(...),
    drive_url: str = Form(...),
    notes: str = Form(""),
):
    profile = voice_clone_service.create_profile(name=name, drive_url=drive_url, notes=notes)
    return {"success": True, "profile": profile}


@app.post("/api/voice-clone/clone-from-drive")
async def clone_voice_from_drive(drive_url: str = Form(...)):
    return voice_clone_service.clone_from_drive(drive_url=drive_url)


@app.post("/api/voice-clone/profiles/{profile_id}/save")
async def save_voice_clone_profile(
    profile_id: str,
    name: str = Form(...),
    notes: str = Form(""),
):
    return voice_clone_service.save_profile(profile_id=profile_id, name=name, notes=notes)


@app.delete("/api/voice-clone/profiles/{profile_id}")
async def delete_voice_clone_profile(profile_id: str):
    return voice_clone_service.delete_profile(profile_id)


@app.post("/api/voice-clone/profiles/{profile_id}/prepare")
async def prepare_voice_clone_profile(profile_id: str):
    return voice_clone_service.prepare_profile(profile_id)


@app.post("/api/voice-clone/profiles/{profile_id}/use")
async def use_saved_voice_clone_profile(profile_id: str):
    return voice_clone_service.use_saved_profile(profile_id)


@app.post("/api/voice-clone/generate")
async def generate_voice_clone(
    profile_id: str = Form(...),
    text: str = Form(...),
    style: str = Form("natural"),
):
    return voice_clone_service.generate(profile_id=profile_id, text=text, style=style)


@app.post("/api/transcribe")
async def transcribe(
    file: UploadFile = File(...),
    model_size: str = Form(DEFAULT_MODEL),
    language: str = Form(None),
    task: str = Form("transcribe"),
    device: str = Form("cpu"),
    beam_size: int = Form(5),
):
    if not file.filename:
        raise HTTPException(status_code=400, detail="No file selected.")

    ext = Path(file.filename).suffix.lower()
    allowed_extensions = set(ALLOWED_EXTENSIONS) | {".avi"}
    if ext not in allowed_extensions:
        raise HTTPException(status_code=400, detail=f"Định dạng không hỗ trợ: {ext}")

    temp_filename = f"upload_{uuid.uuid4().hex[:8]}{ext}"
    temp_path = TEMP_DIR / temp_filename
    wav_path = TEMP_DIR / f"{temp_path.stem}.wav"
    txt_path = OUTPUT_DIR / f"transcript_{uuid.uuid4().hex[:8]}.txt"
    srt_path = OUTPUT_DIR / f"transcript_{uuid.uuid4().hex[:8]}.srt"

    try:
        content = await file.read()
        file_size_mb = len(content) / (1024 * 1024)
        if file_size_mb > MAX_FILE_SIZE_MB:
            raise HTTPException(status_code=413, detail=f"File is too large. Max allowed is {MAX_FILE_SIZE_MB} MB.")

        temp_path.write_bytes(content)
        audio_path = temp_path
        if ext not in {".wav"}:
            if not check_ffmpeg_available():
                raise HTTPException(status_code=503, detail="FFmpeg is not installed or not found in PATH.")
            normalize_media_to_wav(temp_path, wav_path)
            audio_path = wav_path

        compute_type = "int8" if device == "cpu" else "float16"
        result = whisper_service.transcribe(
            audio_path=audio_path,
            model_size=model_size,
            language=language or None,
            task=task,
            device=device,
            compute_type=compute_type,
            beam_size=beam_size,
        )

        transcript_text = result["text"] or ""
        txt_path.write_text(transcript_text, encoding="utf-8")

        srt_lines = []
        for idx, segment in enumerate(result["segments"], start=1):
            srt_lines.append(str(idx))
            srt_lines.append(f"{format_timestamp(segment.start)} --> {format_timestamp(segment.end)}")
            srt_lines.append(segment.text)
            srt_lines.append("")
        srt_path.write_text("\n".join(srt_lines), encoding="utf-8")

        return {
            "success": True,
            "original_filename": file.filename,
            "model": model_size,
            "task": task,
            "device": device,
            "language": result["language"],
            "language_probability": result["language_probability"],
            "duration": result["duration"],
            "text": transcript_text,
            "segments": [
                {"start": segment.start, "end": segment.end, "text": segment.text}
                for segment in result["segments"]
            ],
            "txt_download": f"/outputs/{txt_path.name}",
            "srt_download": f"/outputs/{srt_path.name}",
        }
    except HTTPException:
        raise
    except Exception as exc:
        raise HTTPException(status_code=500, detail=str(exc)) from exc
    finally:
        await file.close()
        for path in (temp_path, wav_path):
            if path.exists():
                try:
                    os.remove(path)
                except OSError:
                    pass


@app.get("/api/download/{filename}")
async def download_file(filename: str):
    safe_name = Path(filename).name
    filepath = OUTPUT_DIR / safe_name
    if not filepath.exists():
        raise HTTPException(status_code=404, detail="File không tồn tại")
    return FileResponse(filepath, filename=safe_name)


@app.get("/download/{filename}")
async def download_output(filename: str):
    return await download_file(filename)


@app.get("/stream/{filename}")
async def stream_audio(filename: str):
    safe_name = Path(filename).name
    filepath = OUTPUT_DIR / safe_name
    if not filepath.exists():
        raise HTTPException(status_code=404, detail="File không tồn tại")
    return FileResponse(filepath, media_type="audio/mpeg", filename=safe_name)
