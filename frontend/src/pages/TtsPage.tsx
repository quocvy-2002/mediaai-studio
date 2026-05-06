import { useEffect, useMemo, useRef, useState } from "react";
import { generateTts, getVoices } from "../api/client";
import type { TtsResponse, VoiceOption } from "../types";
import { formatPitch, formatRate, formatVolume, shortVoiceName } from "../utils";

interface TtsPageProps {
  onAudioReady: (audio: HTMLAudioElement | null) => void;
  onDownload: () => void;
}

const languages = [
  ["vi", "🇻🇳 Tiếng Việt"],
  ["en", "🇺🇸 English (US)"],
  ["en-GB", "🇬🇧 English (UK)"],
  ["zh", "🇨🇳 中文"],
  ["ja", "🇯🇵 日本語"],
  ["ko", "🇰🇷 한국어"],
  ["fr", "🇫🇷 Français"],
  ["es", "🇪🇸 Español"],
  ["de", "🇩🇪 Deutsch"],
  ["it", "🇮🇹 Italiano"],
  ["pt", "🇧🇷 Português"],
  ["th", "🇹🇭 ไทย"],
  ["id", "🇮🇩 Indonesia"],
];

export function TtsPage({ onAudioReady, onDownload }: TtsPageProps) {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [voices, setVoices] = useState<VoiceOption[]>([]);
  const [text, setText] = useState("");
  const [lang, setLang] = useState("vi");
  const [voice, setVoice] = useState("vi-VN-HoaiMyNeural");
  const [style, setStyle] = useState("");
  const [rate, setRate] = useState(0);
  const [pitch, setPitch] = useState(0);
  const [volume, setVolume] = useState(0);
  const [status, setStatus] = useState<"placeholder" | "loading" | "result" | "error">("placeholder");
  const [error, setError] = useState("");
  const [result, setResult] = useState<TtsResponse | null>(null);
  const [lastText, setLastText] = useState("");

  useEffect(() => {
    getVoices().then(setVoices).catch(console.error);
  }, []);

  const filteredVoices = useMemo(() => voices.filter((item) => item.lang === lang), [voices, lang]);

  useEffect(() => {
    if (filteredVoices.length > 0 && !filteredVoices.some((item) => item.id === voice)) {
      setVoice(filteredVoices[0].id);
    }
  }, [filteredVoices, voice]);

  async function submit() {
    const trimmed = text.trim();
    if (!trimmed) return;

    const formData = new FormData();
    formData.append("text", trimmed);
    formData.append("voice", voice);
    formData.append("rate", formatRate(rate));
    formData.append("pitch", formatPitch(pitch));
    formData.append("volume", formatVolume(volume));
    formData.append("style", style.trim());

    setStatus("loading");
    setLastText(trimmed);
    try {
      const data = await generateTts(formData);
      setResult(data);
      setStatus("result");
      window.setTimeout(() => onAudioReady(audioRef.current), 0);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Lỗi server");
      setStatus("error");
    }
  }

  async function copyText() {
    await navigator.clipboard.writeText(lastText);
  }

  function reset() {
    audioRef.current?.pause();
    setText("");
    setStyle("");
    setResult(null);
    setStatus("placeholder");
  }

  return (
    <div className="tab-panel" id="panel-tts">
      <div className="two-col-layout">
        <div className="col-input">
          <div className="card-elevated">
            <h2 className="panel-title">1. Thả chữ vào đây sếp</h2>
            <div className="form-field form-field--full">
              <label className="form-label" htmlFor="tts-text">Lời dặn dò của sếp</label>
              <textarea className="input-textarea" id="tts-text" placeholder="Gõ gì cũng được, AI sẽ rặn chữ thành tiếng cho sếp..." rows={8} maxLength={10000} value={text} onChange={(e) => setText(e.target.value)} />
              <div className="char-counter"><span>{text.length.toLocaleString("vi-VN")}</span> / 10.000 ký tự — cứ chill mà gõ</div>
            </div>
            <div className="form-grid">
              <div className="form-field">
                <label className="form-label" htmlFor="tts-lang">2. Chọn hệ ngôn ngữ</label>
                <select className="input-select" id="tts-lang" value={lang} onChange={(e) => setLang(e.target.value)}>
                  {languages.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
                </select>
              </div>
              <div className="form-field">
                <label className="form-label" htmlFor="tts-voice">3. Chọn tone giọng</label>
                <select className="input-select" id="tts-voice" value={voice} onChange={(e) => setVoice(e.target.value)}>
                  {filteredVoices.map((item) => <option key={item.id} value={item.id}>{item.label}</option>)}
                </select>
              </div>
            </div>
            <div className="form-field form-field--full">
              <label className="form-label" htmlFor="tts-style">4. Phong cách muốn đọc</label>
              <textarea className="input-textarea input-textarea--compact" id="tts-style" placeholder="Ví dụ: đọc như review TikTok vui vẻ, nhấn mạnh CTA, hơi drama nhưng không quá lố..." rows={3} maxLength={300} value={style} onChange={(e) => setStyle(e.target.value)} />
              <p className="field-help">Không bắt buộc. Sếp tự mô tả vibe/tone muốn nghe, AI sẽ dùng nó làm hướng đọc.</p>
            </div>
            <div className="form-field form-field--full">
              <label className="form-label">Tốc độ rặn chữ: <span>{formatRate(rate)}</span></label>
              <input type="range" className="input-range" min={-50} max={100} step={5} value={rate} onChange={(e) => setRate(Number(e.target.value))} />
              <div className="slider-hints"><span>Chill</span><span>Vừa đẹp</span><span>Combat</span></div>
            </div>
            <div className="form-field form-field--full">
              <label className="form-label">Độ bay của giọng: <span>{formatPitch(pitch)}</span></label>
              <input type="range" className="input-range" min={-50} max={50} step={5} value={pitch} onChange={(e) => setPitch(Number(e.target.value))} />
              <div className="slider-hints"><span>Trầm ấm</span><span>Ổn áp</span><span>Bay nóc</span></div>
            </div>
            <div className="form-field form-field--full">
              <label className="form-label">Độ to rõ: <span>{formatVolume(volume)}</span></label>
              <input type="range" className="input-range" min={-50} max={50} step={5} value={volume} onChange={(e) => setVolume(Number(e.target.value))} />
              <div className="slider-hints"><span>Thì thầm</span><span>Vừa tai</span><span>Rõ căng</span></div>
            </div>
            <button className="btn-primary btn-full" type="button" disabled={!text.trim() || status === "loading"} onClick={submit}>🔊 Bắt đầu rặn chữ</button>
          </div>
        </div>
        <div className="col-output">
          <div className="card-elevated" id="tts-output-card">
            {status === "placeholder" && <div className="card--placeholder"><div className="placeholder-icon">🎵</div><p className="placeholder-title">Audio xịn sẽ hiện ở đây</p><p className="placeholder-sub">Dán chữ vào rồi bấm "Bắt đầu rặn chữ" nha sếp</p></div>}
            {status === "loading" && <div className="loading-state"><div className="loading-spinner" /><p className="loading-text">AI đang rặn chữ thành tiếng...</p><p className="loading-sub">Chờ xíu nha, server đang gồng SML</p></div>}
            {status === "result" && result && <div className="result-state"><h3 className="result-title">✅ Xong kèo, nghe thử đi sếp!</h3><div className="badge-row"><span className="badge badge--blue">{result.fallback_used ? `${shortVoiceName(result.voice)} · dự phòng` : shortVoiceName(result.voice)}</span><span className="badge badge--gray">{result.char_count} ký tự · {result.file_size_kb} KB{result.style ? " · có style riêng" : ""}{result.fallback_used ? " · đã tự đổi giọng để tránh lỗi" : ""}</span></div><audio ref={audioRef} controls src={result.stream_url} className="audio-player">Your browser does not support the audio element.</audio><div className="action-row"><a className="btn-primary" href={result.download_url} download={result.filename} onClick={onDownload}>⬇️ Bế MP3 về máy</a><button className="btn-secondary" type="button" onClick={copyText}>📋 Copy lời thoại</button><button className="btn-ghost" type="button" onClick={reset}>🔄 Làm kèo mới</button></div></div>}
            {status === "error" && <div className="error-state"><div className="error-icon">❌</div><p className="error-msg">{error}</p><button className="btn-secondary" type="button" onClick={() => setStatus("placeholder")}>Làm lại kèo này</button></div>}
          </div>
        </div>
      </div>
    </div>
  );
}
