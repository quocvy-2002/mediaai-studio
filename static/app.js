"use strict";

// ══════════════════════════════════════════════════════════════
// 1. DOM REFS
// ══════════════════════════════════════════════════════════════
const $ = (id) => document.getElementById(id);

// Tab
const landingHero = $("landing-hero");
const tabTtsBtn = $("tab-tts-btn");
const tabSttBtn = $("tab-stt-btn");
const tabCloneBtn = $("tab-clone-btn");
const tabDonateBtn = $("tab-donate-btn");
const panelTts = $("panel-tts");
const panelStt = $("panel-stt");
const panelClone = $("panel-clone");
const panelDonate = $("panel-donate");

// Health
const healthDot = $("health-dot");
const healthLabel = $("health-label");

// TTS
const ttsText = $("tts-text");
const ttsCharCount = $("tts-char-count");
const ttsLang = $("tts-lang");
const ttsVoice = $("tts-voice");
const ttsStyle = $("tts-style");
const ttsRate = $("tts-rate");
const ttsPitch = $("tts-pitch");
const ttsVol = $("tts-vol");
const ttsRateVal = $("tts-rate-val");
const ttsPitchVal = $("tts-pitch-val");
const ttsVolVal = $("tts-vol-val");
const ttsSubmit = $("tts-submit");
const ttsPlaceholder = $("tts-placeholder");
const ttsLoading = $("tts-loading");
const ttsResult = $("tts-result");
const ttsError = $("tts-error");
const ttsAudio = $("tts-audio");
const ttsDownloadBtn = $("tts-download-btn");
const ttsResultVoice = $("tts-result-voice");
const ttsResultMeta = $("tts-result-meta");
const ttsCopyBtn = $("tts-copy-btn");
const ttsResetBtn = $("tts-reset-btn");
const ttsErrorMsg = $("tts-error-msg");
const ttsErrorClose = $("tts-error-close");

// STT
const sttDropzone = $("stt-dropzone");
const sttDropzoneContent = $("stt-dropzone-content");
const sttFile = $("stt-file");
const sttFileSelected = $("stt-file-selected");
const sttFileName = $("stt-file-name");
const sttFileSize = $("stt-file-size");
const sttFileClear = $("stt-file-clear");
const sttBrowseBtn = $("stt-browse-btn");
const sttModel = $("stt-model");
const sttLang = $("stt-lang");
const sttTask = $("stt-task");
const sttDevice = $("stt-device");
const sttSubmit = $("stt-submit");
const sttPlaceholder = $("stt-placeholder");
const sttLoading = $("stt-loading");
const sttResult = $("stt-result");
const sttError = $("stt-error");
const sttTranscriptText = $("stt-transcript-text");
const sttResultLang = $("stt-result-lang");
const sttResultModel = $("stt-result-model");
const sttResultDuration = $("stt-result-duration");
const sttDownloadTxt = $("stt-download-txt");
const sttDownloadSrt = $("stt-download-srt");
const sttCopyBtn = $("stt-copy-btn");
const sttResetBtn = $("stt-reset-btn");
const sttErrorMsg = $("stt-error-msg");
const sttErrorClose = $("stt-error-close");

// Voice Clone
const cloneProfileName = $("clone-profile-name");
const cloneProfileNotes = $("clone-profile-notes");
const cloneDriveUrl = $("clone-drive-url");
const cloneSaveProfileBtn = $("clone-save-profile-btn");
const clonePrepareBtn = $("clone-prepare-btn");
const cloneSavedProfileSelect = $("clone-saved-profile-select");
const cloneText = $("clone-text");
const cloneStyle = $("clone-style");
const cloneGenerateBtn = $("clone-generate-btn");
const clonePlaceholder = $("clone-placeholder");
const cloneLoading = $("clone-loading");
const cloneResult = $("clone-result");
const cloneError = $("clone-error");
const cloneErrorMsg = $("clone-error-msg");
const cloneErrorClose = $("clone-error-close");
const cloneAudio = $("clone-audio");
const cloneDownloadBtn = $("clone-download-btn");
const cloneResultProfile = $("clone-result-profile");
const cloneResultMeta = $("clone-result-meta");

// Donate
const donateMessage = $("donate-message");
const donateBillZone = $("donate-bill-zone");
const donateBill = $("donate-bill");
const donateBillEmpty = $("donate-bill-empty");
const donateBillSelected = $("donate-bill-selected");
const donateBillName = $("donate-bill-name");
const donateBillSize = $("donate-bill-size");
const donateBillClear = $("donate-bill-clear");
const donateSubmit = $("donate-submit");
const donateOutputCard = $("donate-output-card");
const donateLoading = $("donate-loading");
const donateResult = $("donate-result");
const donateResultMsg = $("donate-result-msg");
const donateError = $("donate-error");
const donateErrorMsg = $("donate-error-msg");
const donateErrorClose = $("donate-error-close");

// Donation QR popup
const qrDropOverlay = $("qr-drop-overlay");
const qrDropCard = $("qr-drop-card");
const qrDropClose = $("qr-drop-close");

// ══════════════════════════════════════════════════════════════
// 2. STATE
// ══════════════════════════════════════════════════════════════
const TAB_ROUTES = {
  tts: "/tts",
  stt: "/stt",
  clone: "/voice-clone",
  donate: "/donate",
};

const ROUTE_TABS = Object.fromEntries(Object.entries(TAB_ROUTES).map(([tab, route]) => [route, tab]));

let allVoices = [];
let savedCloneProfiles = [];
let currentTtsText = "";
let currentCloneProfile = null;

// ══════════════════════════════════════════════════════════════
// 3. HELPERS
// ══════════════════════════════════════════════════════════════
function formatRate(v) {
  return (v >= 0 ? "+" : "") + v + "%";
}

function formatPitch(v) {
  return (v >= 0 ? "+" : "") + v + "Hz";
}

function formatVol(v) {
  return (v >= 0 ? "+" : "") + v + "%";
}

function formatBytes(bytes) {
  if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + " KB";
  return (bytes / 1024 / 1024).toFixed(1) + " MB";
}

function formatDuration(seconds) {
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return m > 0 ? `${m} phút ${s} giây` : `${s} giây`;
}

function showOnly(container, target) {
  container
    .querySelectorAll(".loading-state, .result-state, .error-state, .card--placeholder")
    .forEach((el) => el.classList.add("hidden"));
  if (target) target.classList.remove("hidden");
}

function showQrDrop() {
  if (!qrDropOverlay || !qrDropCard || !qrDropOverlay.classList.contains("hidden")) return;
  qrDropOverlay.classList.remove("hidden", "is-leaving");
  qrDropOverlay.setAttribute("aria-hidden", "false");
  qrDropCard.classList.remove("qr-drop-card--leave");
  window.requestAnimationFrame(() => qrDropOverlay.classList.add("is-visible"));
}

function showQrDropAfterAudio(audioEl) {
  if (!audioEl) return showQrDrop();

  audioEl.onended = null;
  audioEl.onerror = null;

  audioEl.onended = () => {
    window.setTimeout(showQrDrop, 800);
  };
  audioEl.onerror = () => {
    window.setTimeout(showQrDrop, 1600);
  };
}

function showQrDropAfterDownload() {
  window.setTimeout(showQrDrop, 700);
}

function hideQrDrop() {
  if (!qrDropOverlay || !qrDropCard) return;
  qrDropOverlay.classList.remove("is-visible");
  qrDropOverlay.classList.add("is-leaving");
  qrDropCard.classList.add("qr-drop-card--leave");
  window.setTimeout(() => {
    qrDropOverlay.classList.add("hidden");
    qrDropOverlay.classList.remove("is-leaving");
    qrDropOverlay.setAttribute("aria-hidden", "true");
  }, 360);
}

// ══════════════════════════════════════════════════════════════
// 4. TABS
// ══════════════════════════════════════════════════════════════
function tabFromPath() {
  if (window.location.pathname === "/") return "home";
  return ROUTE_TABS[window.location.pathname] || "home";
}

function switchTab(tabName, updateUrl = true) {
  tabTtsBtn.classList.toggle("active", tabName === "tts");
  tabSttBtn.classList.toggle("active", tabName === "stt");
  tabCloneBtn.classList.toggle("active", tabName === "clone");
  tabDonateBtn.classList.toggle("active", tabName === "donate");
  if (landingHero) landingHero.classList.toggle("hidden", tabName !== "home");
  panelTts.classList.toggle("hidden", tabName !== "tts");
  panelStt.classList.toggle("hidden", tabName !== "stt");
  panelClone.classList.toggle("hidden", tabName !== "clone");
  panelDonate.classList.toggle("hidden", tabName !== "donate");

  if (updateUrl && tabName === "home" && window.location.pathname !== "/") {
    history.pushState({ tab: tabName }, "", "/");
  }

  if (updateUrl && TAB_ROUTES[tabName] && window.location.pathname !== TAB_ROUTES[tabName]) {
    history.pushState({ tab: tabName }, "", TAB_ROUTES[tabName]);
  }
}

// ══════════════════════════════════════════════════════════════
// 5. HEALTH CHECK
// ══════════════════════════════════════════════════════════════
async function checkHealth() {
  try {
    const res = await fetch("/health");
    const data = await res.json();
    if (data.status === "ok") {
      healthDot.className = "health-dot ok";
      healthLabel.textContent = "Online";
    } else {
      throw new Error("not ok");
    }
  } catch {
    healthDot.className = "health-dot err";
    healthLabel.textContent = "Offline";
  }
}

// ══════════════════════════════════════════════════════════════
// 6. LOAD & FILTER VOICES
// ══════════════════════════════════════════════════════════════
async function loadVoices() {
  try {
    const res = await fetch("/api/tts/voices");
    const data = await res.json();
    allVoices = data.voices || [];
    filterVoicesByLang(ttsLang.value);
  } catch (e) {
    console.error("loadVoices error:", e);
  }
}

function filterVoicesByLang(lang) {
  const filtered = lang ? allVoices.filter((v) => v.lang === lang) : allVoices;

  ttsVoice.innerHTML = "";
  filtered.forEach((v) => {
    const opt = document.createElement("option");
    opt.value = v.id || v.name;
    opt.textContent = v.label;
    ttsVoice.appendChild(opt);
  });
}

// ══════════════════════════════════════════════════════════════
// 7. CHAR COUNTER
// ══════════════════════════════════════════════════════════════
function updateTtsCounter() {
  const len = ttsText.value.length;
  ttsCharCount.textContent = len.toLocaleString("vi-VN");
  ttsSubmit.disabled = len === 0;
}

// ══════════════════════════════════════════════════════════════
// 8. SLIDER DISPLAY
// ══════════════════════════════════════════════════════════════
function updateSliderDisplays() {
  ttsRateVal.textContent = formatRate(Number(ttsRate.value));
  ttsPitchVal.textContent = formatPitch(Number(ttsPitch.value));
  ttsVolVal.textContent = formatVol(Number(ttsVol.value));
}

// ══════════════════════════════════════════════════════════════
// 9. TTS SUBMIT
// ══════════════════════════════════════════════════════════════
async function submitTts() {
  currentTtsText = ttsText.value.trim();
  if (!currentTtsText) return;

  const ttsOutputCard = $("tts-output-card");
  showOnly(ttsOutputCard, ttsLoading);
  ttsSubmit.disabled = true;

  const fd = new FormData();
  fd.append("text", currentTtsText);
  fd.append("voice", ttsVoice.value);
  fd.append("rate", formatRate(Number(ttsRate.value)));
  fd.append("pitch", formatPitch(Number(ttsPitch.value)));
  fd.append("volume", formatVol(Number(ttsVol.value)));
  fd.append("style", ttsStyle.value.trim());

  try {
    const res = await fetch("/api/tts", { method: "POST", body: fd });
    const data = await res.json();

    if (!res.ok) throw new Error(data.detail || "Lỗi server");

    ttsAudio.src = data.stream_url;
    ttsDownloadBtn.href = data.download_url;
    ttsDownloadBtn.setAttribute("download", data.filename);

    const shortVoice = String(data.voice || "").split("-").pop().replace("Neural", "");
    ttsResultVoice.textContent = data.fallback_used ? `${shortVoice} · dự phòng` : shortVoice;
    ttsResultMeta.textContent = `${data.char_count} ký tự · ${data.file_size_kb} KB${data.style ? " · có style riêng" : ""}${data.fallback_used ? " · đã tự đổi giọng để tránh lỗi" : ""}`;

    showOnly(ttsOutputCard, ttsResult);
    showQrDropAfterAudio(ttsAudio);
  } catch (err) {
    ttsErrorMsg.textContent = err.message;
    showOnly(ttsOutputCard, ttsError);
  } finally {
    ttsSubmit.disabled = ttsText.value.length === 0;
  }
}

// ══════════════════════════════════════════════════════════════
// 10. TTS COPY
// ══════════════════════════════════════════════════════════════
async function copyTtsText() {
  try {
    await navigator.clipboard.writeText(currentTtsText);
    const orig = ttsCopyBtn.textContent;
    ttsCopyBtn.textContent = "✓ Đã copy";
    setTimeout(() => {
      ttsCopyBtn.textContent = orig;
    }, 2000);
  } catch {
    console.error("Copy failed");
  }
}

// ══════════════════════════════════════════════════════════════
// 11. TTS RESET
// ══════════════════════════════════════════════════════════════
function resetTts() {
  ttsAudio.pause();
  ttsAudio.src = "";
  ttsText.value = "";
  ttsStyle.value = "";
  updateTtsCounter();
  showOnly($("tts-output-card"), ttsPlaceholder);
}

// ══════════════════════════════════════════════════════════════
// 12. STT FILE INPUT
// ══════════════════════════════════════════════════════════════
const VALID_EXT = new Set([".mp3", ".mp4", ".wav", ".m4a", ".ogg", ".webm", ".flac", ".mkv", ".avi"]);
const VALID_BILL_EXT = new Set([".jpg", ".jpeg", ".png", ".webp"]);

function handleFileSelected(file) {
  if (!file) return;
  const ext = "." + file.name.split(".").pop().toLowerCase();
  if (!VALID_EXT.has(ext)) {
    alert(`Định dạng không hỗ trợ: ${ext}\nVui lòng chọn: ${[...VALID_EXT].join(", ")}`);
    return;
  }
  sttFileName.textContent = file.name;
  sttFileSize.textContent = formatBytes(file.size);
  sttDropzoneContent.classList.add("hidden");
  sttFileSelected.classList.remove("hidden");
  sttSubmit.disabled = false;
}

function clearSttFile() {
  sttFile.value = "";
  sttFileSelected.classList.add("hidden");
  sttDropzoneContent.classList.remove("hidden");
  sttSubmit.disabled = true;
}

// ══════════════════════════════════════════════════════════════
// 13. STT SUBMIT
// ══════════════════════════════════════════════════════════════
async function submitStt() {
  const file = sttFile.files[0];
  if (!file) return;

  const sttOutputCard = $("stt-output-card");
  showOnly(sttOutputCard, sttLoading);
  sttSubmit.disabled = true;

  const fd = new FormData();
  fd.append("file", file);
  fd.append("model_size", sttModel.value);
  fd.append("language", sttLang.value);
  fd.append("task", sttTask.value);
  fd.append("device", sttDevice.value);
  fd.append("beam_size", "5");

  try {
    const res = await fetch("/api/transcribe", { method: "POST", body: fd });
    const data = await res.json();

    if (!res.ok) throw new Error(data.detail || "Lỗi transcribe");

    sttTranscriptText.textContent = data.text;
    sttResultLang.textContent =
      (data.language || "??").toUpperCase() + " " + ((data.language_probability || 0) * 100).toFixed(0) + "%";
    sttResultModel.textContent = data.model || sttModel.value;
    sttResultDuration.textContent = formatDuration(data.duration || 0);

    if (data.txt_download) {
      sttDownloadTxt.href = data.txt_download;
      sttDownloadTxt.style.display = "";
    } else {
      sttDownloadTxt.style.display = "none";
    }

    if (data.srt_download) {
      sttDownloadSrt.href = data.srt_download;
      sttDownloadSrt.style.display = "";
    } else {
      sttDownloadSrt.style.display = "none";
    }

    showOnly(sttOutputCard, sttResult);
    showQrDrop();
  } catch (err) {
    sttErrorMsg.textContent = err.message;
    showOnly(sttOutputCard, sttError);
  } finally {
    sttSubmit.disabled = !sttFile.files[0];
  }
}

// ══════════════════════════════════════════════════════════════
// 14. STT COPY
// ══════════════════════════════════════════════════════════════
async function copySttText() {
  try {
    await navigator.clipboard.writeText(sttTranscriptText.textContent);
    const orig = sttCopyBtn.textContent;
    sttCopyBtn.textContent = "✓ Đã copy";
    setTimeout(() => {
      sttCopyBtn.textContent = orig;
    }, 2000);
  } catch {
    console.error("Copy failed");
  }
}

// ══════════════════════════════════════════════════════════════
// 15. STT RESET
// ══════════════════════════════════════════════════════════════
function resetStt() {
  clearSttFile();
  showOnly($("stt-output-card"), sttPlaceholder);
}

function showCloneState(target) {
  [clonePlaceholder, cloneLoading, cloneResult, cloneError].forEach((el) => el.classList.add("hidden"));
  if (target) target.classList.remove("hidden");
}

function updateCloneGenerateAvailability() {
  cloneGenerateBtn.disabled = !currentCloneProfile;
}

function showCloneError(message) {
  cloneErrorMsg.textContent = message || "Đã xảy ra lỗi voice clone";
  showCloneState(cloneError);
}

function renderSavedCloneProfiles() {
  cloneSavedProfileSelect.innerHTML = '<option value="">Chọn giọng đã lưu để dùng lại</option>';
  savedCloneProfiles.forEach((profile) => {
    const option = document.createElement("option");
    option.value = profile.id;
    option.textContent = profile.display_name || profile.name || "Giọng đã lưu";
    cloneSavedProfileSelect.appendChild(option);
  });
}

async function loadSavedCloneProfiles() {
  try {
    const res = await fetch("/api/voice-clone/profiles?saved_only=true");
    const data = await res.json();
    if (!res.ok) throw new Error(data.detail || "Không tải được danh sách giọng đã lưu");
    savedCloneProfiles = data.profiles || [];
    renderSavedCloneProfiles();
  } catch (err) {
    console.error("loadSavedCloneProfiles error:", err);
  }
}

async function useSavedCloneProfile() {
  const profileId = cloneSavedProfileSelect.value;
  if (!profileId) return;

  showCloneState(cloneLoading);
  try {
    const res = await fetch(`/api/voice-clone/profiles/${profileId}/use`, { method: "POST" });
    const data = await res.json();
    if (!res.ok) throw new Error(data.detail || "Không dùng lại được giọng đã lưu");
    currentCloneProfile = data.profile;
    cloneResultProfile.textContent = data.profile.display_name || data.profile.name;
    const engineText = data.engine_available ? "Đã nạp giọng đã lưu · nhập text rồi tạo audio" : "Đã nạp mẫu từ giọng đã lưu nhưng chưa có engine tạo giọng";
    cloneResultMeta.textContent = `${engineText} · ${data.sample_count} samples`;
    updateCloneGenerateAvailability();
    showCloneState(cloneResult);
  } catch (err) {
    showCloneError(err.message);
  }
}

async function saveCloneProfile() {
  if (!currentCloneProfile) return showCloneError("Clone thử một giọng trước rồi hãy lưu");
  if (!cloneProfileName.value.trim()) return showCloneError("Đặt biệt danh cho giọng trước khi lưu");

  const fd = new FormData();
  fd.append("name", cloneProfileName.value.trim());
  fd.append("notes", cloneProfileNotes.value.trim());

  showCloneState(cloneLoading);
  try {
    const res = await fetch(`/api/voice-clone/profiles/${currentCloneProfile.id}/save`, { method: "POST", body: fd });
    const data = await res.json();
    if (!res.ok) throw new Error(data.detail || "Không lưu được profile");
    cloneProfileName.value = "";
    cloneProfileNotes.value = "";
    currentCloneProfile = data.profile;
    await loadSavedCloneProfiles();
    cloneSavedProfileSelect.value = data.profile.id;
    cloneResultProfile.textContent = data.profile.display_name || data.profile.name;
    cloneResultMeta.textContent = "Đã lưu giọng này · lần sau chọn trong dropdown ở Bước 2";
    updateCloneGenerateAvailability();
    showCloneState(cloneResult);
  } catch (err) {
    showCloneError(err.message);
  }
}

async function prepareCloneProfile() {
  const driveUrl = cloneDriveUrl.value.trim();
  if (!driveUrl) return showCloneError("Dán link Drive public để clone thử giọng trước");

  const fd = new FormData();
  fd.append("drive_url", driveUrl);
  showCloneState(cloneLoading);
  try {
    const res = await fetch("/api/voice-clone/clone-from-drive", { method: "POST", body: fd });
    const data = await res.json();
    if (!res.ok) throw new Error(data.detail || "Không clone được giọng từ Drive");
    currentCloneProfile = data.profile;
    cloneSavedProfileSelect.value = "";
    cloneDriveUrl.value = "";
    cloneResultProfile.textContent = data.profile.display_name || data.profile.name;
    const engineText = data.engine_available ? "Clone xong · nhập text rồi tạo audio ngay" : "Đã nạp mẫu nhưng chưa có engine tạo giọng";
    cloneResultMeta.textContent = `${engineText} · ${data.sample_count} samples`;
    updateCloneGenerateAvailability();
    showCloneState(cloneResult);
  } catch (err) {
    showCloneError(err.message);
  }
}

async function generateCloneVoice() {
  if (!currentCloneProfile) return showCloneError("Dán link Drive và bấm “Clone thử giọng này” trước");
  if (!cloneText.value.trim()) return showCloneError("Text không được để trống");

  const fd = new FormData();
  fd.append("profile_id", currentCloneProfile.id);
  fd.append("text", cloneText.value.trim());
  fd.append("style", cloneStyle.value);
  showCloneState(cloneLoading);

  try {
    const res = await fetch("/api/voice-clone/generate", { method: "POST", body: fd });
    const data = await res.json();
    if (!res.ok) throw new Error(data.detail || "Không tạo được giọng clone");
    cloneAudio.src = data.stream_url;
    cloneDownloadBtn.href = data.download_url;
    cloneDownloadBtn.setAttribute("download", data.filename);
    cloneResultProfile.textContent = data.profile_name;
    cloneResultMeta.textContent = data.clone_fallback
      ? `${data.filename} · fallback Edge TTS · chưa phải clone thật`
      : `${data.filename} · ${cloneStyle.options[cloneStyle.selectedIndex].textContent}`;
    showCloneState(cloneResult);
    showQrDropAfterAudio(cloneAudio);
  } catch (err) {
    showCloneError(err.message);
  }
}

function showDonateState(target) {
  [donateLoading, donateResult, donateError].forEach((el) => el.classList.add("hidden"));
  if (target) target.classList.remove("hidden");
}

function handleDonationBill(file) {
  if (!file) return;
  const ext = "." + file.name.split(".").pop().toLowerCase();
  if (!VALID_BILL_EXT.has(ext)) {
    showDonateError(`Bill chỉ hỗ trợ: ${[...VALID_BILL_EXT].join(", ")}`);
    donateBill.value = "";
    return;
  }
  if (file.size > 5 * 1024 * 1024) {
    showDonateError("Ảnh bill tối đa 5 MB nha sếp");
    donateBill.value = "";
    return;
  }
  donateBillName.textContent = file.name;
  donateBillSize.textContent = formatBytes(file.size);
  donateBillEmpty.classList.add("hidden");
  donateBillSelected.classList.remove("hidden");
}

function clearDonationBill() {
  donateBill.value = "";
  donateBillSelected.classList.add("hidden");
  donateBillEmpty.classList.remove("hidden");
}

function showDonateError(message) {
  donateErrorMsg.textContent = message || "Bill chưa gửi được";
  showDonateState(donateError);
}

async function submitDonation() {
  const fd = new FormData();
  fd.append("message", donateMessage.value.trim());
  if (donateBill.files[0]) fd.append("bill", donateBill.files[0]);

  showDonateState(donateLoading);
  donateSubmit.disabled = true;
  try {
    const res = await fetch("/api/donations/submit", { method: "POST", body: fd });
    const data = await res.json();
    if (!res.ok) throw new Error(data.detail || "Không gửi được bill");
    donateResultMsg.textContent = data.message || "AD đã nhận tín hiệu yêu thương!";
    donateMessage.value = "";
    clearDonationBill();
    showDonateState(donateResult);
  } catch (err) {
    showDonateError(err.message);
  } finally {
    donateSubmit.disabled = false;
  }
}

// ══════════════════════════════════════════════════════════════
// 16. INIT
// ══════════════════════════════════════════════════════════════
document.addEventListener("DOMContentLoaded", () => {
  tabTtsBtn.addEventListener("click", () => switchTab("tts"));
  tabSttBtn.addEventListener("click", () => switchTab("stt"));
  tabCloneBtn.addEventListener("click", () => switchTab("clone"));
  tabDonateBtn.addEventListener("click", () => switchTab("donate"));

  ttsLang.addEventListener("change", () => filterVoicesByLang(ttsLang.value));
  ttsText.addEventListener("input", updateTtsCounter);
  ttsRate.addEventListener("input", updateSliderDisplays);
  ttsPitch.addEventListener("input", updateSliderDisplays);
  ttsVol.addEventListener("input", updateSliderDisplays);
  ttsSubmit.addEventListener("click", submitTts);
  ttsDownloadBtn.addEventListener("click", showQrDropAfterDownload);
  ttsCopyBtn.addEventListener("click", copyTtsText);
  ttsResetBtn.addEventListener("click", resetTts);
  ttsErrorClose.addEventListener("click", () => showOnly($("tts-output-card"), ttsPlaceholder));

  sttBrowseBtn.addEventListener("click", (event) => {
    event.stopPropagation();
    sttFile.click();
  });
  sttFile.addEventListener("change", () => {
    if (sttFile.files[0]) handleFileSelected(sttFile.files[0]);
  });
  sttFileClear.addEventListener("click", (event) => {
    event.stopPropagation();
    clearSttFile();
  });
  sttDropzone.addEventListener("click", () => sttFile.click());
  sttDropzone.addEventListener("dragover", (e) => {
    e.preventDefault();
    sttDropzone.classList.add("drag-over");
  });
  sttDropzone.addEventListener("dragleave", () => {
    sttDropzone.classList.remove("drag-over");
  });
  sttDropzone.addEventListener("drop", (e) => {
    e.preventDefault();
    sttDropzone.classList.remove("drag-over");
    const file = e.dataTransfer.files[0];
    if (file) handleFileSelected(file);
  });
  sttSubmit.addEventListener("click", submitStt);
  sttCopyBtn.addEventListener("click", copySttText);
  sttResetBtn.addEventListener("click", resetStt);
  sttErrorClose.addEventListener("click", () => showOnly($("stt-output-card"), sttPlaceholder));

  cloneSaveProfileBtn.addEventListener("click", saveCloneProfile);
  clonePrepareBtn.addEventListener("click", prepareCloneProfile);
  cloneSavedProfileSelect.addEventListener("change", useSavedCloneProfile);
  cloneGenerateBtn.addEventListener("click", generateCloneVoice);
  cloneDownloadBtn.addEventListener("click", showQrDropAfterDownload);
  cloneErrorClose.addEventListener("click", () => showCloneState(clonePlaceholder));

  donateBillZone.addEventListener("click", () => donateBill.click());
  donateBill.addEventListener("change", () => {
    if (donateBill.files[0]) handleDonationBill(donateBill.files[0]);
  });
  donateBillClear.addEventListener("click", (event) => {
    event.stopPropagation();
    clearDonationBill();
  });
  donateSubmit.addEventListener("click", submitDonation);
  donateErrorClose.addEventListener("click", () => showDonateState(null));
  qrDropClose.addEventListener("click", hideQrDrop);
  qrDropOverlay.addEventListener("click", (event) => {
    if (event.target === qrDropOverlay) hideQrDrop();
  });
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") hideQrDrop();
  });

  const initialTab = window.__ACTIVE_TAB__ || tabFromPath();
  switchTab(initialTab, false);
  window.addEventListener("popstate", () => switchTab(tabFromPath(), false));

  updateTtsCounter();
  updateSliderDisplays();
  checkHealth();
  loadVoices();
  loadSavedCloneProfiles();
});
