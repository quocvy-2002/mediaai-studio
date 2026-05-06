import contextlib
import json
import os
import subprocess
import sys
import time
from pathlib import Path

os.environ.setdefault("COQUI_TOS_AGREED", "1")
os.environ.setdefault("PYTHONIOENCODING", "utf-8")

import torch
from TTS.api import TTS

MODEL_NAME = "tts_models/multilingual/multi-dataset/xtts_v2"
DEFAULT_LANGUAGE = "en"


def log(message: str) -> None:
    print(message, file=sys.stderr, flush=True)


class XttsWorker:
    def __init__(self) -> None:
        self.device = "cuda" if torch.cuda.is_available() else "cpu"
        self.model = self._load_model(use_gpu=self.device == "cuda")
        self.speaker_cache: dict[str, tuple[float, str]] = {}

    def _load_model(self, use_gpu: bool):
        log(f"Loading XTTS model on {'cuda' if use_gpu else 'cpu'}")
        with contextlib.redirect_stdout(sys.stderr):
            return TTS(MODEL_NAME, gpu=use_gpu)

    def _speaker_wav(self, sample_path: Path, output_path: Path) -> Path:
        if not sample_path.exists():
            raise FileNotFoundError(f"Sample file not found: {sample_path}")

        cache_key = str(sample_path.resolve())
        sample_mtime = sample_path.stat().st_mtime
        cached = self.speaker_cache.get(cache_key)
        if cached and cached[0] == sample_mtime and Path(cached[1]).exists():
            return Path(cached[1])

        if sample_path.suffix.lower() == ".wav":
            speaker_path = sample_path
        else:
            speaker_path = output_path.with_name(f"{output_path.stem}_speaker.wav")
            subprocess.run(
                [
                    "ffmpeg",
                    "-y",
                    "-i",
                    str(sample_path),
                    "-vn",
                    "-ac",
                    "1",
                    "-ar",
                    "24000",
                    str(speaker_path),
                ],
                check=True,
                capture_output=True,
                text=True,
            )

        self.speaker_cache[cache_key] = (sample_mtime, str(speaker_path))
        return speaker_path

    def generate(self, request: dict) -> dict:
        started = time.perf_counter()
        sample_path = Path(request["sample"])
        output_path = Path(request["output"])
        output_path.parent.mkdir(parents=True, exist_ok=True)
        speaker_path = self._speaker_wav(sample_path, output_path)
        language = request.get("language") or DEFAULT_LANGUAGE

        try:
            with contextlib.redirect_stdout(sys.stderr):
                self.model.tts_to_file(
                    text=request["text"],
                    speaker_wav=str(speaker_path),
                    language=language,
                    file_path=str(output_path),
                )
        except RuntimeError as exc:
            if self.device != "cuda":
                raise
            log(f"GPU generation failed, retrying on CPU: {exc}")
            torch.cuda.empty_cache()
            self.device = "cpu"
            self.model = self._load_model(use_gpu=False)
            with contextlib.redirect_stdout(sys.stderr):
                self.model.tts_to_file(
                    text=request["text"],
                    speaker_wav=str(speaker_path),
                    language=language,
                    file_path=str(output_path),
                )

        return {
            "id": request.get("id"),
            "success": True,
            "output": str(output_path),
            "engine": "xtts_worker",
            "device": self.device,
            "seconds": round(time.perf_counter() - started, 3),
        }


def respond(payload: dict) -> None:
    print(json.dumps(payload, ensure_ascii=False), flush=True)


def main() -> None:
    worker = XttsWorker()
    log("XTTS worker ready")
    for line in sys.stdin:
        line = line.strip()
        if not line:
            continue
        try:
            request = json.loads(line)
            if request.get("command") == "shutdown":
                respond({"id": request.get("id"), "success": True, "shutdown": True})
                break
            respond(worker.generate(request))
        except Exception as exc:
            respond({"id": locals().get("request", {}).get("id"), "success": False, "error": str(exc)})


if __name__ == "__main__":
    main()
