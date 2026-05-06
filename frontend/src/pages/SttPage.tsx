import { useRef, useState } from "react";
import { transcribeMedia } from "../api/client";
import type { TranscribeResponse } from "../types";
import { formatBytes, formatDuration } from "../utils";

interface SttPageProps {
  onResult: () => void;
}

const validExtensions = new Set([".mp3", ".mp4", ".wav", ".m4a", ".ogg", ".webm", ".flac", ".mkv", ".avi"]);

export function SttPage({ onResult }: SttPageProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [file, setFile] = useState<File | null>(null);
  const [model, setModel] = useState("base");
  const [language, setLanguage] = useState("");
  const [task, setTask] = useState("transcribe");
  const [device, setDevice] = useState("cpu");
  const [dragging, setDragging] = useState(false);
  const [status, setStatus] = useState<"placeholder" | "loading" | "result" | "error">("placeholder");
  const [error, setError] = useState("");
  const [result, setResult] = useState<TranscribeResponse | null>(null);

  function selectFile(nextFile: File | null) {
    if (!nextFile) return;
    const ext = `.${nextFile.name.split(".").pop()?.toLowerCase() || ""}`;
    if (!validExtensions.has(ext)) {
      setError(`Định dạng không hỗ trợ: ${ext}. Vui lòng chọn: ${Array.from(validExtensions).join(", ")}`);
      setStatus("error");
      return;
    }
    setFile(nextFile);
  }

  function clearFile() {
    setFile(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
  }

  async function submit() {
    if (!file) return;

    const formData = new FormData();
    formData.append("file", file);
    formData.append("model_size", model);
    formData.append("language", language);
    formData.append("task", task);
    formData.append("device", device);
    formData.append("beam_size", "5");

    setStatus("loading");
    try {
      const data = await transcribeMedia(formData);
      setResult(data);
      setStatus("result");
      onResult();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Lỗi transcribe");
      setStatus("error");
    }
  }

  async function copyText() {
    if (result?.text) await navigator.clipboard.writeText(result.text);
  }

  function reset() {
    clearFile();
    setResult(null);
    setStatus("placeholder");
  }

  return (
    <div className="tab-panel" id="panel-stt">
      <div className="two-col-layout">
        <div className="col-input">
          <div className="card-elevated">
            <h2 className="panel-title">Quăng file vào để AI nghe hộ</h2>
            <div
              className={`dropzone ${dragging ? "drag-over" : ""}`}
              onClick={() => fileInputRef.current?.click()}
              onDragOver={(event) => {
                event.preventDefault();
                setDragging(true);
              }}
              onDragLeave={() => setDragging(false)}
              onDrop={(event) => {
                event.preventDefault();
                setDragging(false);
                selectFile(event.dataTransfer.files[0] || null);
              }}
            >
              <input
                ref={fileInputRef}
                type="file"
                className="file-input-hidden"
                accept=".mp3,.mp4,.wav,.m4a,.ogg,.webm,.flac,.mkv,.avi"
                onChange={(event) => selectFile(event.target.files?.[0] || null)}
              />
              {!file && (
                <div className="dropzone-content">
                  <div className="dropzone-icon">📁</div>
                  <p className="dropzone-title">Kéo thả file vô đây cho nóng</p>
                  <p className="dropzone-sub">hoặc thích thì</p>
                  <button className="btn-secondary" type="button" onClick={(event) => event.stopPropagation()}>
                    Chọn file liền tay
                  </button>
                  <p className="dropzone-formats">MP3, MP4, WAV, M4A, OGG, WebM, FLAC, MKV, AVI</p>
                </div>
              )}
              {file && (
                <div className="file-selected">
                  <div className="file-selected-icon">🎵</div>
                  <div className="file-selected-info">
                    <p className="file-selected-name">{file.name}</p>
                    <p className="file-selected-size">{formatBytes(file.size)}</p>
                  </div>
                  <button className="btn-icon" type="button" title="Xóa file" onClick={(event) => { event.stopPropagation(); clearFile(); }}>✕</button>
                </div>
              )}
            </div>
            <div className="form-grid">
              <div className="form-field">
                <label className="form-label" htmlFor="stt-model">Độ lực của AI</label>
                <select className="input-select" id="stt-model" value={model} onChange={(event) => setModel(event.target.value)}>
                  <option value="tiny">Tiny (siêu tốc, đọc tạm ổn)</option>
                  <option value="base">Base (ngon-bổ-nhẹ)</option>
                  <option value="small">Small (cân kèo ổn áp)</option>
                  <option value="medium">Medium (nghe kỹ hơn)</option>
                  <option value="large-v3">Large v3 (try hard độ chính xác)</option>
                </select>
              </div>
              <div className="form-field">
                <label className="form-label" htmlFor="stt-lang">AI đoán tiếng gì?</label>
                <select className="input-select" id="stt-lang" value={language} onChange={(event) => setLanguage(event.target.value)}>
                  <option value="">Tự bắt bài ngôn ngữ</option>
                  <option value="vi">Tiếng Việt</option>
                  <option value="en">English</option>
                  <option value="zh">中文</option>
                  <option value="ja">日本語</option>
                  <option value="ko">한국어</option>
                  <option value="fr">Français</option>
                  <option value="es">Español</option>
                </select>
              </div>
            </div>
            <div className="form-grid">
              <div className="form-field">
                <label className="form-label" htmlFor="stt-task">Muốn AI làm gì?</label>
                <select className="input-select" id="stt-task" value={task} onChange={(event) => setTask(event.target.value)}>
                  <option value="transcribe">Gỡ băng y chang lời gốc</option>
                  <option value="translate">Dịch luôn sang tiếng Anh</option>
                </select>
              </div>
              <div className="form-field">
                <label className="form-label" htmlFor="stt-device">Máy chạy bằng gì?</label>
                <select className="input-select" id="stt-device" value={device} onChange={(event) => setDevice(event.target.value)}>
                  <option value="cpu">CPU (chậm mà chắc)</option>
                  <option value="cuda">GPU CUDA (có card thì bay)</option>
                </select>
              </div>
            </div>
            <button className="btn-primary btn-full" type="button" disabled={!file || status === "loading"} onClick={submit}>🎤 Bắt đầu gỡ băng</button>
          </div>
        </div>
        <div className="col-output">
          <div className="card-elevated" id="stt-output-card">
            {status === "placeholder" && <div className="card--placeholder"><div className="placeholder-icon">📝</div><p className="placeholder-title">Chữ sẽ bung ra ở đây</p><p className="placeholder-sub">Upload file rồi bấm "Bắt đầu gỡ băng" nha</p></div>}
            {status === "loading" && <div className="loading-state"><div className="loading-spinner" /><p className="loading-text">AI đang vểnh tai nghe file...</p><p className="loading-sub">File càng dài thì server càng phải gồng nha</p><div className="progress-bar-wrap"><div className="progress-bar-track"><div className="progress-bar-fill" /></div><p className="progress-label">Đang nghe từng chữ...</p></div></div>}
            {status === "result" && result && <div className="result-state"><h3 className="result-title">✅ Gỡ băng xong, quá mượt!</h3><div className="badge-row"><span className="badge badge--blue">{(result.language || "??").toUpperCase()} {((result.language_probability || 0) * 100).toFixed(0)}%</span><span className="badge badge--gray">{result.model || model}</span><span className="badge badge--green">{formatDuration(result.duration || 0)}</span></div><div className="transcript-box"><p>{result.text}</p></div><div className="action-row">{result.txt_download && <a className="btn-primary" href={result.txt_download} download="transcript.txt">⬇️ Lấy file TXT</a>}{result.srt_download && <a className="btn-secondary" href={result.srt_download} download="transcript.srt">⬇️ Lấy phụ đề SRT</a>}<button className="btn-ghost" type="button" onClick={copyText}>📋 Copy chữ</button><button className="btn-ghost" type="button" onClick={reset}>🔄 Gỡ file khác</button></div></div>}
            {status === "error" && <div className="error-state"><div className="error-icon">❌</div><p className="error-msg">{error}</p><button className="btn-secondary" type="button" onClick={() => setStatus("placeholder")}>Thử kèo khác</button></div>}
          </div>
        </div>
      </div>
    </div>
  );
}
