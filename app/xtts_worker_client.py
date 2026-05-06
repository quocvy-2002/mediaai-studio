import json
import os
import subprocess
import threading
import uuid
from pathlib import Path
from typing import Any

from app.config import BASE_DIR


class XttsWorkerClient:
    def __init__(self) -> None:
        self.python_path = BASE_DIR / ".venv-xtts" / "Scripts" / "python.exe"
        self.worker_path = BASE_DIR / "scripts" / "xtts_worker.py"
        self.process: subprocess.Popen | None = None
        self.lock = threading.Lock()

    def is_available(self) -> bool:
        return self.python_path.exists() and self.worker_path.exists()

    def generate(self, text: str, sample: Path, output: Path, language: str = "en", timeout: int = 1800) -> dict[str, Any]:
        if not self.is_available():
            raise RuntimeError("XTTS worker is not available")

        with self.lock:
            self._ensure_process()
            request_id = uuid.uuid4().hex
            request = {
                "id": request_id,
                "text": text,
                "sample": str(sample),
                "output": str(output),
                "language": language,
            }
            assert self.process is not None and self.process.stdin is not None and self.process.stdout is not None
            try:
                self.process.stdin.write(json.dumps(request, ensure_ascii=False) + "\n")
                self.process.stdin.flush()
                response_line = self.process.stdout.readline()
            except Exception:
                self._stop_process()
                raise

            if not response_line:
                self._stop_process()
                raise RuntimeError("XTTS worker stopped without response")

            try:
                response = json.loads(response_line)
            except json.JSONDecodeError as exc:
                self._stop_process()
                raise RuntimeError(f"XTTS worker returned invalid JSON: {response_line[:300]}") from exc

            if response.get("id") != request_id:
                self._stop_process()
                raise RuntimeError("XTTS worker response id mismatch")
            if not response.get("success"):
                raise RuntimeError(response.get("error") or "XTTS worker generation failed")
            return response

    def shutdown(self) -> None:
        with self.lock:
            if not self.process:
                return
            try:
                if self.process.stdin and self.process.poll() is None:
                    request_id = uuid.uuid4().hex
                    self.process.stdin.write(json.dumps({"id": request_id, "command": "shutdown"}) + "\n")
                    self.process.stdin.flush()
                    self.process.wait(timeout=10)
            except Exception:
                self._stop_process()
            finally:
                self.process = None

    def _ensure_process(self) -> None:
        if self.process and self.process.poll() is None:
            return

        env = os.environ.copy()
        env["PYTHONIOENCODING"] = "utf-8"
        env["COQUI_TOS_AGREED"] = "1"
        self.process = subprocess.Popen(
            [str(self.python_path), str(self.worker_path)],
            cwd=str(BASE_DIR),
            stdin=subprocess.PIPE,
            stdout=subprocess.PIPE,
            stderr=subprocess.DEVNULL,
            text=True,
            encoding="utf-8",
            errors="replace",
            env=env,
            bufsize=1,
        )

    def _stop_process(self) -> None:
        if not self.process:
            return
        try:
            if self.process.poll() is None:
                self.process.terminate()
                try:
                    self.process.wait(timeout=10)
                except subprocess.TimeoutExpired:
                    self.process.kill()
        finally:
            self.process = None


xtts_worker_client = XttsWorkerClient()
