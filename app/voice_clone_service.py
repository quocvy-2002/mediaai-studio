import asyncio
import json
import re
import shutil
import subprocess
import uuid
from dataclasses import asdict, dataclass
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

from fastapi import HTTPException

from app.config import OUTPUT_DIR, VOICE_CLONE_ENGINE_COMMAND, VOICE_PROFILE_DB, VOICE_PROFILE_DIR
from app.tts_service import synthesize_tts
from app.xtts_worker_client import xtts_worker_client

SUPPORTED_SAMPLE_EXTENSIONS = {".mp3", ".mp4", ".wav", ".m4a", ".ogg", ".webm", ".flac", ".mkv", ".avi"}
STYLE_PROMPTS = {
    "natural": "Tự nhiên, gần gũi, nhịp đọc đời thường.",
    "energetic": "Nhiều năng lượng, rõ CTA, hợp quảng cáo.",
    "emotional": "Giàu cảm xúc, có nhấn nhá, hợp kể chuyện.",
    "calm": "Trầm ấm, chậm rãi, tạo cảm giác chữa lành.",
    "news": "Rõ ràng, mạch lạc, phong cách MC hoặc bản tin.",
    "funny": "Vui vẻ, trẻ trung, có vibe Gen Z.",
}
DRIVE_FOLDER_PATTERNS = [
    re.compile(r"drive\.google\.com/drive/(?:u/\d+/)?folders/([a-zA-Z0-9_-]+)"),
]
DRIVE_FILE_PATTERNS = [
    re.compile(r"drive\.google\.com/file/d/([a-zA-Z0-9_-]+)"),
    re.compile(r"drive\.google\.com/(?:open|uc)\?[^\s#]*[?&]?id=([a-zA-Z0-9_-]+)"),
    re.compile(r"[?&]id=([a-zA-Z0-9_-]+)"),
]


def utc_now() -> str:
    return datetime.now(timezone.utc).isoformat()


@dataclass
class VoiceCloneProfileEntity:
    id: str
    display_name: str
    drive_url: str
    drive_source_type: str
    drive_source_id: str
    local_dir: str
    sample_path: str
    speaker_wav_path: str
    notes: str
    status: str
    sample_count: int
    temporary: bool
    created_at: str
    updated_at: str

    @classmethod
    def from_profile(cls, profile: dict[str, Any]) -> "VoiceCloneProfileEntity":
        return cls(
            id=profile["id"],
            display_name=profile.get("display_name") or profile.get("name", ""),
            drive_url=profile.get("drive_url", ""),
            drive_source_type=profile.get("drive_source_type", ""),
            drive_source_id=profile.get("drive_source_id", ""),
            local_dir=profile.get("local_dir", ""),
            sample_path=profile.get("sample_path", ""),
            speaker_wav_path=profile.get("speaker_wav_path", ""),
            notes=profile.get("notes", ""),
            status=profile.get("status", "saved"),
            sample_count=int(profile.get("sample_count", 0) or 0),
            temporary=bool(profile.get("temporary", False)),
            created_at=profile.get("created_at", ""),
            updated_at=profile.get("updated_at", ""),
        )

    def to_profile(self) -> dict[str, Any]:
        profile = asdict(self)
        profile["name"] = self.display_name
        profile["drive_folder_id"] = self.drive_source_id if self.drive_source_type == "folder" else ""
        return profile


class VoiceCloneService:
    def __init__(self, db_path: Path = VOICE_PROFILE_DB, profile_dir: Path = VOICE_PROFILE_DIR) -> None:
        self.db_path = db_path
        self.profile_dir = profile_dir
        self.profile_dir.mkdir(parents=True, exist_ok=True)
        if not self.db_path.exists():
            self._write_profiles([])

    def list_profiles(self) -> list[dict[str, Any]]:
        return self._read_profiles()

    def list_saved_profiles(self) -> list[dict[str, Any]]:
        return [profile for profile in self._read_profiles() if not profile.get("temporary")]

    def create_profile(self, name: str, drive_url: str, notes: str = "") -> dict[str, Any]:
        name = name.strip()
        if not name:
            raise HTTPException(status_code=400, detail="Tên gợi nhớ không được để trống")
        return self._create_profile_record(name=name, drive_url=drive_url, notes=notes, temporary=False)

    def clone_from_drive(self, drive_url: str) -> dict[str, Any]:
        profile = self._create_profile_record(name="Giọng clone thử", drive_url=drive_url, notes="", temporary=True)
        prepared = self.prepare_profile(profile["id"])
        return {**prepared, "temporary": True}

    def save_profile(self, profile_id: str, name: str, notes: str = "") -> dict[str, Any]:
        name = name.strip()
        notes = notes.strip()
        if not name:
            raise HTTPException(status_code=400, detail="Đặt tên gợi nhớ cho giọng trước khi lưu")
        updated = self._update_profile(profile_id, name=name, display_name=name, notes=notes, temporary=False, updated_at=utc_now())
        return {"success": True, "profile": updated}

    def delete_profile(self, profile_id: str) -> dict[str, Any]:
        profiles = self._read_profiles()
        kept = [profile for profile in profiles if profile["id"] != profile_id]
        if len(kept) == len(profiles):
            raise HTTPException(status_code=404, detail="Không tìm thấy voice profile")
        profile_path = self.profile_dir / profile_id
        if profile_path.exists():
            shutil.rmtree(profile_path)
        self._write_profiles(kept)
        return {"success": True, "deleted_id": profile_id}

    def prepare_profile(self, profile_id: str, force_download: bool = False) -> dict[str, Any]:
        profile = self._get_profile(profile_id)
        local_dir = Path(profile["local_dir"])
        local_dir.mkdir(parents=True, exist_ok=True)

        existing_sample_count = self._count_samples(local_dir)
        if existing_sample_count > 0 and not force_download:
            return self._mark_profile_prepared(profile, local_dir, existing_sample_count)

        if not shutil.which("gdown"):
            self._update_profile(profile_id, status="needs_gdown", updated_at=utc_now())
            raise HTTPException(
                status_code=501,
                detail="Cần cài gdown để tải public Google Drive folder: python -m pip install gdown",
            )

        if profile.get("drive_source_type") == "file":
            command = [
                "gdown",
                profile["drive_url"],
                "--output",
                str(local_dir),
            ]
        else:
            command = [
                "gdown",
                "--folder",
                profile["drive_url"],
                "--output",
                str(local_dir),
            ]
        result = subprocess.run(command, capture_output=True, text=True, timeout=900)
        if result.returncode != 0:
            self._update_profile(profile_id, status="download_error", updated_at=utc_now())
            output = result.stderr.strip() or result.stdout.strip()
            if "Cannot retrieve the public link" in output or "permission" in output.lower():
                raise HTTPException(status_code=502, detail="Link Drive hợp lệ nhưng chưa tải được. Hãy bật quyền 'Anyone with the link' cho folder/file rồi thử lại")
            raise HTTPException(status_code=502, detail=output or "Không tải được Google Drive source")

        sample_count = self._count_samples(local_dir)
        return self._mark_profile_prepared(profile, local_dir, sample_count)

    def use_saved_profile(self, profile_id: str) -> dict[str, Any]:
        profile = self._get_profile(profile_id)
        if profile.get("temporary"):
            raise HTTPException(status_code=400, detail="Giọng này chưa được lưu để dùng lại")
        prepared = self.prepare_profile(profile_id)
        return {**prepared, "reused": True}

    def generate(self, profile_id: str, text: str, style: str = "natural") -> dict[str, Any]:
        text = text.strip()
        if not text:
            raise HTTPException(status_code=400, detail="Text không được để trống")
        profile = self._get_profile(profile_id)
        if profile.get("status") not in {"ready", "samples_ready"}:
            raise HTTPException(status_code=400, detail="Giọng này chưa sẵn sàng. Hãy clone/nạp mẫu giọng trước")
        local_dir = Path(profile["local_dir"])
        sample_count = self._count_samples(local_dir)
        if sample_count == 0 and not profile.get("temporary"):
            profile = self.prepare_profile(profile_id)["profile"]
            local_dir = Path(profile["local_dir"])
            sample_count = self._count_samples(local_dir)
        if sample_count == 0:
            raise HTTPException(status_code=400, detail="Profile chưa có sample. Hãy bấm Bắt đầu clone giọng trước")

        style = style if style in STYLE_PROMPTS else "natural"
        if VOICE_CLONE_ENGINE_COMMAND:
            return self._generate_with_external_engine(profile, text, local_dir, style)

        engine = self._detect_clone_engine()
        if engine is None:
            return self._generate_with_edge_fallback(profile, text, local_dir, style)

        return self._generate_with_xtts(profile, text, local_dir, style)

    def parse_drive_url(self, drive_url: str) -> dict[str, str] | None:
        if "drive.google.com" not in drive_url:
            return None
        for pattern in DRIVE_FOLDER_PATTERNS:
            match = pattern.search(drive_url)
            if match:
                return {"type": "folder", "id": match.group(1)}
        for pattern in DRIVE_FILE_PATTERNS:
            match = pattern.search(drive_url)
            if match:
                return {"type": "file", "id": match.group(1)}
        return None

    def extract_drive_folder_id(self, drive_url: str) -> str | None:
        parsed = self.parse_drive_url(drive_url)
        if parsed and parsed["type"] == "folder":
            return parsed["id"]
        return None

    def _mark_profile_prepared(self, profile: dict[str, Any], local_dir: Path, sample_count: int) -> dict[str, Any]:
        changes: dict[str, Any] = {"sample_count": sample_count, "updated_at": utc_now()}
        if sample_count == 0:
            changes["status"] = "no_samples"
        elif self._clone_engine_available():
            changes["status"] = "ready"
            sample = self._first_sample(local_dir)
            if sample is not None:
                try:
                    speaker_wav = self._ensure_speaker_wav(profile, sample)
                    changes["sample_path"] = str(sample)
                    changes["speaker_wav_path"] = str(speaker_wav)
                    changes["speaker_wav_updated_at"] = utc_now()
                except Exception:
                    changes["sample_path"] = str(sample)
        else:
            changes["status"] = "samples_ready"
            sample = self._first_sample(local_dir)
            if sample is not None:
                changes["sample_path"] = str(sample)
        updated = self._update_profile(profile["id"], **changes)
        return {"success": True, "profile": updated, "sample_count": sample_count, "engine_available": self._clone_engine_available()}

    def _clone_engine_available(self) -> bool:
        return bool(VOICE_CLONE_ENGINE_COMMAND) or self._detect_clone_engine() is not None

    def _detect_clone_engine(self) -> str | None:
        try:
            import TTS  # noqa: F401
        except ImportError:
            return None
        return "xtts"

    def _generate_with_xtts(self, profile: dict[str, Any], text: str, local_dir: Path, style: str) -> dict[str, Any]:
        sample = self._first_sample(local_dir)
        if sample is None:
            raise HTTPException(status_code=400, detail="Không tìm thấy sample audio/video hợp lệ")

        try:
            from TTS.api import TTS
        except ImportError as exc:
            raise HTTPException(status_code=501, detail="Chưa cài Coqui TTS/XTTS") from exc

        output_filename = f"clone_{uuid.uuid4().hex[:8]}.wav"
        output_path = OUTPUT_DIR / output_filename
        model = TTS("tts_models/multilingual/multi-dataset/xtts_v2")
        model.tts_to_file(text=text, speaker_wav=str(sample), language="vi", file_path=str(output_path))
        return self._audio_response(profile, output_filename, sample, style)

    def _generate_with_edge_fallback(self, profile: dict[str, Any], text: str, local_dir: Path, style: str) -> dict[str, Any]:
        sample = self._first_sample(local_dir)
        if sample is None:
            raise HTTPException(status_code=400, detail="Không tìm thấy sample audio/video hợp lệ")

        result = self._run_async_tts(
            synthesize_tts(
                text=text,
                voice_id="vi-VN-HoaiMyNeural",
                rate="+0%",
                pitch="+0Hz",
                volume="+0%",
                output_dir=str(OUTPUT_DIR),
                style="",
            )
        )
        return {
            **self._audio_response(profile, result["filename"], sample, style),
            "engine": "edge_tts_fallback",
            "clone_fallback": True,
            "warning": "Máy chưa có engine clone local nên tạm tạo audio bằng giọng Việt mặc định. Muốn clone giọng thật, cần cài Coqui XTTS hoặc cấu hình VOICE_CLONE_ENGINE_COMMAND.",
        }

    def _run_async_tts(self, coroutine):
        try:
            return asyncio.run(coroutine)
        except RuntimeError:
            loop = asyncio.new_event_loop()
            try:
                return loop.run_until_complete(coroutine)
            finally:
                loop.close()

    def _generate_with_external_engine(self, profile: dict[str, Any], text: str, local_dir: Path, style: str) -> dict[str, Any]:
        sample = self._first_sample(local_dir)
        if sample is None:
            raise HTTPException(status_code=400, detail="Không tìm thấy sample audio/video hợp lệ")

        output_filename = f"clone_{uuid.uuid4().hex[:8]}.wav"
        output_path = OUTPUT_DIR / output_filename
        speaker_wav = self._ensure_speaker_wav(profile, sample)

        if xtts_worker_client.is_available():
            try:
                worker_result = xtts_worker_client.generate(text=text, sample=speaker_wav, output=output_path, language="en")
                if output_path.exists():
                    return {
                        **self._audio_response(profile, output_filename, speaker_wav, style),
                        "engine": "xtts_worker",
                        "worker_used": True,
                        "device": worker_result.get("device", "unknown"),
                        "generation_seconds": worker_result.get("seconds"),
                    }
            except Exception:
                pass

        command = VOICE_CLONE_ENGINE_COMMAND.format(
            text=text,
            sample=str(speaker_wav),
            output=str(output_path),
            profile_id=profile["id"],
            profile_name=profile["name"],
            local_dir=str(local_dir),
            style=style,
            style_prompt=STYLE_PROMPTS[style],
        )
        result = subprocess.run(command, capture_output=True, text=True, shell=True, timeout=1800)
        if result.returncode != 0:
            raise HTTPException(status_code=502, detail=result.stderr.strip() or result.stdout.strip() or "Voice clone engine failed")
        if not output_path.exists():
            raise HTTPException(status_code=502, detail="Voice clone engine không tạo file audio đầu ra")
        return {**self._audio_response(profile, output_filename, speaker_wav, style), "engine": "xtts_subprocess", "worker_used": False}

    def _audio_response(self, profile: dict[str, Any], output_filename: str, sample: Path, style: str) -> dict[str, Any]:
        return {
            "success": True,
            "filename": output_filename,
            "stream_url": f"/outputs/{output_filename}",
            "download_url": f"/outputs/{output_filename}",
            "profile_id": profile["id"],
            "profile_name": profile["name"],
            "sample": str(sample),
            "style": style,
            "style_prompt": STYLE_PROMPTS[style],
        }

    def _speaker_wav_path(self, profile: dict[str, Any]) -> Path:
        return Path(profile["local_dir"]) / "speaker_cache.wav"

    def _ensure_speaker_wav(self, profile: dict[str, Any], sample: Path) -> Path:
        speaker_wav = self._speaker_wav_path(profile)
        if speaker_wav.exists() and speaker_wav.stat().st_mtime >= sample.stat().st_mtime:
            return speaker_wav
        subprocess.run(
            [
                "ffmpeg",
                "-y",
                "-i",
                str(sample),
                "-vn",
                "-ac",
                "1",
                "-ar",
                "24000",
                str(speaker_wav),
            ],
            check=True,
            capture_output=True,
            text=True,
            timeout=900,
        )
        return speaker_wav

    def _first_sample(self, local_dir: Path) -> Path | None:
        for path in local_dir.rglob("*"):
            if path.is_file() and path.suffix.lower() in SUPPORTED_SAMPLE_EXTENSIONS:
                return path
        return None

    def _count_samples(self, local_dir: Path) -> int:
        if not local_dir.exists():
            return 0
        return sum(1 for path in local_dir.rglob("*") if path.is_file() and path.suffix.lower() in SUPPORTED_SAMPLE_EXTENSIONS)

    def _get_profile(self, profile_id: str) -> dict[str, Any]:
        for profile in self._read_profiles():
            if profile["id"] == profile_id:
                return profile
        raise HTTPException(status_code=404, detail="Không tìm thấy voice profile")

    def _create_profile_record(self, name: str, drive_url: str, notes: str = "", temporary: bool = False) -> dict[str, Any]:
        drive_url = drive_url.strip()
        notes = notes.strip()
        drive_source = self.parse_drive_url(drive_url)
        if not drive_source:
            raise HTTPException(status_code=400, detail="Link Google Drive không hợp lệ. Hãy dùng link public folder hoặc link file audio/video trên Google Drive")

        profiles = self._read_profiles()
        profile_id = uuid.uuid4().hex[:12]
        local_dir = self.profile_dir / profile_id
        local_dir.mkdir(parents=True, exist_ok=True)
        now = utc_now()
        entity = VoiceCloneProfileEntity(
            id=profile_id,
            display_name=name,
            drive_url=drive_url,
            drive_source_type=drive_source["type"],
            drive_source_id=drive_source["id"],
            local_dir=str(local_dir),
            sample_path="",
            speaker_wav_path="",
            notes=notes,
            status="saved",
            sample_count=0,
            temporary=temporary,
            created_at=now,
            updated_at=now,
        )
        profile = entity.to_profile()
        profiles.append(profile)
        self._write_profiles(profiles)
        return profile

    def _update_profile(self, profile_id: str, **changes: Any) -> dict[str, Any]:
        profiles = self._read_profiles()
        for index, profile in enumerate(profiles):
            if profile["id"] == profile_id:
                updated = {**profile, **changes}
                if "name" in changes and "display_name" not in changes:
                    updated["display_name"] = changes["name"]
                if "display_name" in changes and "name" not in changes:
                    updated["name"] = changes["display_name"]
                profiles[index] = self._normalize_profile(updated)
                self._write_profiles(profiles)
                return profiles[index]
        raise HTTPException(status_code=404, detail="Không tìm thấy voice profile")

    def _normalize_profile(self, profile: dict[str, Any]) -> dict[str, Any]:
        normalized = VoiceCloneProfileEntity.from_profile(profile).to_profile()
        for key, value in profile.items():
            if key not in normalized:
                normalized[key] = value
        return normalized

    def _read_profiles(self) -> list[dict[str, Any]]:
        try:
            profiles = json.loads(self.db_path.read_text(encoding="utf-8"))
        except (json.JSONDecodeError, FileNotFoundError):
            return []
        return [self._normalize_profile(profile) for profile in profiles]

    def _write_profiles(self, profiles: list[dict[str, Any]]) -> None:
        self.db_path.parent.mkdir(parents=True, exist_ok=True)
        self.db_path.write_text(json.dumps(profiles, ensure_ascii=False, indent=2), encoding="utf-8")


voice_clone_service = VoiceCloneService()
