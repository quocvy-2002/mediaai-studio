export type AppRoute = "home" | "tts" | "stt" | "clone" | "donate";

export interface HealthResponse {
  status: string;
  service: string;
  ffmpeg_available: boolean;
}

export interface VoiceOption {
  id: string;
  label: string;
  lang: string;
  gender?: string;
}

export interface TtsResponse {
  success: boolean;
  stream_url: string;
  download_url: string;
  filename: string;
  file_size_kb: number;
  char_count: number;
  voice: string;
  requested_voice: string;
  fallback_used: boolean;
  style: string;
}

export interface TranscribeResponse {
  success: boolean;
  original_filename: string;
  model: string;
  task: string;
  device: string;
  language: string;
  language_probability: number;
  duration: number;
  text: string;
  segments: Array<{ start: number; end: number; text: string }>;
  txt_download: string;
  srt_download: string;
}

export interface VoiceCloneProfile {
  id: string;
  name: string;
  display_name?: string;
  drive_url: string;
  drive_source_type: string;
  drive_source_id: string;
  drive_folder_id?: string;
  created_at: string;
  updated_at: string;
  status: string;
  sample_count: number;
  local_dir: string;
  sample_path?: string;
  speaker_wav_path?: string;
  notes: string;
  temporary: boolean;
}

export interface VoiceClonePrepareResponse {
  success: boolean;
  profile: VoiceCloneProfile;
  sample_count: number;
  engine_available: boolean;
  temporary?: boolean;
  reused?: boolean;
}

export interface VoiceCloneGenerateResponse {
  success: boolean;
  filename: string;
  stream_url: string;
  download_url: string;
  profile_id: string;
  profile_name: string;
  sample: string;
  style: string;
  style_prompt: string;
  engine?: string;
  worker_used?: boolean;
  device?: string;
  generation_seconds?: number;
  clone_fallback?: boolean;
  warning?: string;
}

export interface DonationResponse {
  success: boolean;
  message: string;
  bill: string | null;
}
