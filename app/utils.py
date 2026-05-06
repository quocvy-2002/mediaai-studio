from __future__ import annotations

import shutil
import subprocess
from pathlib import Path
from typing import Iterable


def allowed_file(filename: str, allowed_extensions: Iterable[str]) -> bool:
    return Path(filename).suffix.lower() in set(allowed_extensions)


def check_ffmpeg_available() -> bool:
    return shutil.which('ffmpeg') is not None


def normalize_media_to_wav(input_path: Path, output_path: Path) -> None:
    """
    Convert audio/video to mono 16k WAV for more stable transcription.
    """
    cmd = [
        'ffmpeg',
        '-y',
        '-i',
        str(input_path),
        '-vn',
        '-ac',
        '1',
        '-ar',
        '16000',
        '-f',
        'wav',
        str(output_path),
    ]

    completed = subprocess.run(
        cmd,
        capture_output=True,
        text=True,
        check=False,
    )

    if completed.returncode != 0:
        raise RuntimeError(completed.stderr.strip() or 'FFmpeg failed to process the file.')


def format_timestamp(seconds: float) -> str:
    hours = int(seconds // 3600)
    minutes = int((seconds % 3600) // 60)
    secs = int(seconds % 60)
    milliseconds = int((seconds - int(seconds)) * 1000)
    return f'{hours:02}:{minutes:02}:{secs:02},{milliseconds:03}'
