export function formatRate(value: number): string {
  return `${value >= 0 ? "+" : ""}${value}%`;
}

export function formatPitch(value: number): string {
  return `${value >= 0 ? "+" : ""}${value}Hz`;
}

export function formatVolume(value: number): string {
  return `${value >= 0 ? "+" : ""}${value}%`;
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}

export function formatDuration(seconds: number): string {
  const minutes = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return minutes > 0 ? `${minutes} phút ${secs} giây` : `${secs} giây`;
}

export function shortVoiceName(voice: string): string {
  return String(voice || "").split("-").pop()?.replace("Neural", "") || voice;
}
