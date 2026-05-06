import argparse
import os
import subprocess
from pathlib import Path

os.environ.setdefault("COQUI_TOS_AGREED", "1")
os.environ.setdefault("PYTHONIOENCODING", "utf-8")

import torch
from TTS.api import TTS


def main() -> None:
    parser = argparse.ArgumentParser(description="Generate cloned speech with Coqui XTTS v2.")
    parser.add_argument("--text", required=True)
    parser.add_argument("--sample", required=True)
    parser.add_argument("--output", required=True)
    parser.add_argument("--language", default="en")
    args = parser.parse_args()

    sample_path = Path(args.sample)
    output_path = Path(args.output)
    output_path.parent.mkdir(parents=True, exist_ok=True)

    if not sample_path.exists():
        raise FileNotFoundError(f"Sample file not found: {sample_path}")

    speaker_path = sample_path
    if sample_path.suffix.lower() != ".wav":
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

    use_gpu = torch.cuda.is_available()
    try:
        model = TTS("tts_models/multilingual/multi-dataset/xtts_v2", gpu=use_gpu)
        model.tts_to_file(
            text=args.text,
            speaker_wav=str(speaker_path),
            language=args.language,
            file_path=str(output_path),
        )
    except RuntimeError as exc:
        if not use_gpu:
            raise
        print(f"GPU generation failed, retrying on CPU: {exc}")
        if torch.cuda.is_available():
            torch.cuda.empty_cache()
        model = TTS("tts_models/multilingual/multi-dataset/xtts_v2", gpu=False)
        model.tts_to_file(
            text=args.text,
            speaker_wav=str(speaker_path),
            language=args.language,
            file_path=str(output_path),
        )


if __name__ == "__main__":
    main()
