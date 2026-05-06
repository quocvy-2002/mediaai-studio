import { useEffect, useRef, useState } from "react";
import { cloneFromDrive, generateCloneVoice, getSavedVoiceProfiles, saveVoiceProfile, useSavedVoiceProfile } from "../api/client";
import type { VoiceCloneGenerateResponse, VoiceCloneProfile } from "../types";

interface VoiceClonePageProps {
  onAudioReady: (audio: HTMLAudioElement | null) => void;
  onDownload: () => void;
}

const styleLabels: Record<string, string> = {
  natural: "Tự nhiên, gần gũi",
  energetic: "Năng lượng, quảng cáo",
  emotional: "Cảm xúc, storytelling",
  calm: "Trầm ấm, chữa lành",
  news: "Rõ ràng, MC/bản tin",
  funny: "Vui vẻ, Gen Z",
};

function profileName(profile: VoiceCloneProfile | null) {
  return profile?.display_name || profile?.name || "Giọng clone";
}

export function VoiceClonePage({ onAudioReady, onDownload }: VoiceClonePageProps) {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [savedProfiles, setSavedProfiles] = useState<VoiceCloneProfile[]>([]);
  const [currentProfile, setCurrentProfile] = useState<VoiceCloneProfile | null>(null);
  const [selectedProfileId, setSelectedProfileId] = useState("");
  const [driveUrl, setDriveUrl] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [notes, setNotes] = useState("");
  const [text, setText] = useState("");
  const [style, setStyle] = useState("natural");
  const [status, setStatus] = useState<"placeholder" | "loading" | "result" | "error">("placeholder");
  const [error, setError] = useState("");
  const [meta, setMeta] = useState("");
  const [generated, setGenerated] = useState<VoiceCloneGenerateResponse | null>(null);

  useEffect(() => {
    loadSavedProfiles();
  }, []);

  async function loadSavedProfiles() {
    try {
      setSavedProfiles(await getSavedVoiceProfiles());
    } catch (err) {
      console.error(err);
    }
  }

  function showError(message: string) {
    setError(message || "Đã xảy ra lỗi voice clone");
    setStatus("error");
  }

  async function prepareFromDrive() {
    const trimmed = driveUrl.trim();
    if (!trimmed) {
      showError("Dán link Drive public để clone thử giọng trước");
      return;
    }

    setStatus("loading");
    setGenerated(null);
    try {
      const data = await cloneFromDrive(trimmed);
      setCurrentProfile(data.profile);
      setSelectedProfileId("");
      setDriveUrl("");
      setMeta(`${data.engine_available ? "Clone xong · nhập text rồi tạo audio ngay" : "Đã nạp mẫu nhưng chưa có engine tạo giọng"} · ${data.sample_count} samples`);
      setStatus("result");
    } catch (err) {
      showError(err instanceof Error ? err.message : "Không clone được giọng từ Drive");
    }
  }

  async function saveCurrentProfile() {
    if (!currentProfile) {
      showError("Clone thử một giọng trước rồi hãy lưu");
      return;
    }
    if (!displayName.trim()) {
      showError("Đặt biệt danh cho giọng trước khi lưu");
      return;
    }

    setStatus("loading");
    try {
      const data = await saveVoiceProfile(currentProfile.id, displayName.trim(), notes.trim());
      setDisplayName("");
      setNotes("");
      setCurrentProfile(data.profile);
      await loadSavedProfiles();
      setSelectedProfileId(data.profile.id);
      setMeta("Đã lưu giọng này · lần sau chọn trong dropdown ở Bước 2");
      setStatus("result");
    } catch (err) {
      showError(err instanceof Error ? err.message : "Không lưu được profile");
    }
  }

  async function useSavedProfile(profileId: string) {
    setSelectedProfileId(profileId);
    if (!profileId) return;

    setStatus("loading");
    setGenerated(null);
    try {
      const data = await useSavedVoiceProfile(profileId);
      setCurrentProfile(data.profile);
      setMeta(`${data.engine_available ? "Đã nạp giọng đã lưu · nhập text rồi tạo audio" : "Đã nạp mẫu từ giọng đã lưu nhưng chưa có engine tạo giọng"} · ${data.sample_count} samples`);
      setStatus("result");
    } catch (err) {
      showError(err instanceof Error ? err.message : "Không dùng lại được giọng đã lưu");
    }
  }

  async function generate() {
    if (!currentProfile) {
      showError("Dán link Drive và bấm “Clone thử giọng này” trước");
      return;
    }
    if (!text.trim()) {
      showError("Text không được để trống");
      return;
    }

    const formData = new FormData();
    formData.append("profile_id", currentProfile.id);
    formData.append("text", text.trim());
    formData.append("style", style);

    setStatus("loading");
    try {
      const data = await generateCloneVoice(formData);
      setGenerated(data);
      setMeta(data.clone_fallback ? `${data.filename} · fallback Edge TTS · chưa phải clone thật` : `${data.filename} · ${styleLabels[style]}`);
      setStatus("result");
      window.setTimeout(() => onAudioReady(audioRef.current), 0);
    } catch (err) {
      showError(err instanceof Error ? err.message : "Không tạo được giọng clone");
    }
  }

  return (
    <div className="tab-panel" id="panel-clone">
      <div className="two-col-layout">
        <div className="col-input">
          <div className="card-elevated">
            <span className="donate-kicker">Bước 1 · Clone thử trước</span>
            <h2 className="panel-title">Dán link Drive rồi clone ngay</h2>
            <div className="form-field form-field--full">
              <label className="form-label" htmlFor="clone-drive-url">Link Drive public chứa giọng mẫu</label>
              <input className="input-text" id="clone-drive-url" placeholder="Dán link folder hoặc file audio/video Google Drive public vào đây..." value={driveUrl} onChange={(event) => setDriveUrl(event.target.value)} />
              <p className="field-help">Bước này nạp mẫu giọng trước. Để tạo audio bằng giọng clone, máy cần có engine clone local như Coqui XTTS hoặc VOICE_CLONE_ENGINE_COMMAND.</p>
            </div>
            <div className="action-row"><button className="btn-primary" type="button" disabled={status === "loading"} onClick={prepareFromDrive}>🧬 Clone thử giọng này</button></div>
          </div>
          <div className="card-elevated clone-profile-card clone-save-card">
            <span className="donate-kicker">Lưu nếu thấy ưng</span>
            <h2 className="panel-title">Đặt tên để lần sau khỏi dán link</h2>
            <div className="form-grid">
              <div className="form-field"><label className="form-label" htmlFor="clone-profile-name">Biệt danh cho giọng</label><input className="input-text" id="clone-profile-name" placeholder="Ví dụ: Giọng chị đẹp miền Nam" value={displayName} onChange={(event) => setDisplayName(event.target.value)} /></div>
              <div className="form-field"><label className="form-label" htmlFor="clone-profile-notes">Note nhẹ cho dễ nhớ</label><input className="input-text" id="clone-profile-notes" placeholder="Ví dụ: dùng cho video review, quảng cáo..." value={notes} onChange={(event) => setNotes(event.target.value)} /></div>
            </div>
            <p className="field-help">Nút này chỉ dùng sau khi đã clone thử và thấy giọng ổn áp.</p>
            <button className="btn-secondary btn-full" type="button" disabled={status === "loading"} onClick={saveCurrentProfile}>💾 Lưu giọng này để dùng lại</button>
          </div>
        </div>
        <div className="col-output">
          <div className="card-elevated" id="clone-output-card">
            <div className="form-field form-field--full">
              <span className="donate-kicker">Bước 2 · Tạo audio thử</span>
              <label className="form-label" htmlFor="clone-saved-profile-select">Chọn giọng đã lưu</label>
              <select className="input-select" id="clone-saved-profile-select" value={selectedProfileId} onChange={(event) => useSavedProfile(event.target.value)}>
                <option value="">Chọn giọng đã lưu để dùng lại</option>
                {savedProfiles.map((profile) => <option key={profile.id} value={profile.id}>{profileName(profile)}</option>)}
              </select>
              <p className="field-help">Chọn tên gợi nhớ đã lưu, hệ thống sẽ dùng lại link Drive của giọng đó để nạp mẫu/clone lại khi cần.</p>
            </div>
            <div className="form-field form-field--full"><label className="form-label" htmlFor="clone-text">Kịch bản muốn giọng clone đọc</label><textarea className="input-textarea" id="clone-text" placeholder="Chọn giọng đã lưu hoặc clone thử từ link Drive, sau đó nhập câu thoại tại đây..." rows={7} value={text} onChange={(event) => setText(event.target.value)} /></div>
            <div className="form-field form-field--full">
              <label className="form-label" htmlFor="clone-style">Phong cách giọng đọc</label>
              <select className="input-select" id="clone-style" value={style} onChange={(event) => setStyle(event.target.value)}>
                {Object.entries(styleLabels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
              </select>
              <p className="field-help">Phong cách giúp định hướng cảm xúc cho engine clone giọng khi tạo audio.</p>
            </div>
            <button className="btn-primary btn-full" type="button" disabled={!currentProfile || status === "loading"} onClick={generate}>🔊 Tạo text-to-voice bằng giọng clone</button>
            {status === "placeholder" && <div className="card--placeholder clone-state"><div className="placeholder-icon">🧬</div><p className="placeholder-title">Chưa có giọng clone sẵn sàng</p><p className="placeholder-sub">Dán link Drive, bấm “Clone thử giọng này”, nghe thấy ổn rồi mới lưu lại.</p></div>}
            {status === "loading" && <div className="loading-state clone-state"><div className="loading-spinner" /><p className="loading-text">AI đang clone hoặc sản xuất giọng...</p><p className="loading-sub">Nếu đang clone profile, hệ thống sẽ nạp mẫu trước rồi mới cho tạo audio.</p></div>}
            {status === "result" && <div className="result-state clone-state"><h3 className="result-title">✅ Clone giọng xong, nghe có cháy không!</h3><div className="badge-row"><span className="badge badge--blue">{generated?.profile_name || profileName(currentProfile)}</span><span className="badge badge--gray">{meta}</span></div>{generated && <><audio ref={audioRef} controls src={generated.stream_url} className="audio-player">Your browser does not support the audio element.</audio><div className="action-row"><a className="btn-primary" href={generated.download_url} download={generated.filename} onClick={onDownload}>⬇️ Bế audio về máy</a></div></>}</div>}
            {status === "error" && <div className="error-state clone-state"><div className="error-icon">⚠️</div><p className="error-msg">{error}</p><button className="btn-secondary" type="button" onClick={() => setStatus("placeholder")}>Đóng drama</button></div>}
          </div>
        </div>
      </div>
    </div>
  );
}
