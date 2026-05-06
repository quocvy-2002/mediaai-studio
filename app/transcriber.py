from __future__ import annotations

from dataclasses import dataclass
from pathlib import Path
from typing import Optional

from faster_whisper import WhisperModel


@dataclass
class SegmentData:
    start: float
    end: float
    text: str


class WhisperService:
    def __init__(self) -> None:
        self._model_cache: dict[tuple[str, str, str], WhisperModel] = {}

    def _get_model(self, model_size: str, device: str, compute_type: str) -> WhisperModel:
        key = (model_size, device, compute_type)
        if key not in self._model_cache:
            self._model_cache[key] = WhisperModel(
                model_size,
                device=device,
                compute_type=compute_type,
            )
        return self._model_cache[key]

    def transcribe(
        self,
        audio_path: Path,
        model_size: str = 'small',
        language: Optional[str] = None,
        task: str = 'transcribe',
        device: str = 'cpu',
        compute_type: str = 'int8',
        beam_size: int = 5,
    ) -> dict:
        model = self._get_model(model_size, device, compute_type)

        segments, info = model.transcribe(
            str(audio_path),
            language=language or None,
            task=task,
            beam_size=beam_size,
            vad_filter=True,
        )

        collected_segments: list[SegmentData] = []
        transcript_parts: list[str] = []

        for segment in segments:
            text = segment.text.strip()
            if not text:
                continue
            transcript_parts.append(text)
            collected_segments.append(
                SegmentData(
                    start=float(segment.start),
                    end=float(segment.end),
                    text=text,
                )
            )

        return {
            'text': ' '.join(transcript_parts).strip(),
            'language': getattr(info, 'language', None),
            'language_probability': getattr(info, 'language_probability', None),
            'duration': getattr(info, 'duration', None),
            'segments': collected_segments,
        }


whisper_service = WhisperService()
