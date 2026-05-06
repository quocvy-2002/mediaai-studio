import type {
  DonationResponse,
  HealthResponse,
  TranscribeResponse,
  TtsResponse,
  VoiceCloneGenerateResponse,
  VoiceClonePrepareResponse,
  VoiceCloneProfile,
  VoiceOption,
} from "../types";

async function parseResponse<T>(response: Response): Promise<T> {
  const data = await response.json();
  if (!response.ok) {
    throw new Error(data.detail || data.message || "Request failed");
  }
  return data as T;
}

export async function getHealth(): Promise<HealthResponse> {
  return parseResponse<HealthResponse>(await fetch("/health"));
}

export async function getVoices(): Promise<VoiceOption[]> {
  const data = await parseResponse<{ voices: VoiceOption[] }>(await fetch("/api/tts/voices"));
  return data.voices || [];
}

export async function generateTts(formData: FormData): Promise<TtsResponse> {
  return parseResponse<TtsResponse>(await fetch("/api/tts", { method: "POST", body: formData }));
}

export async function transcribeMedia(formData: FormData): Promise<TranscribeResponse> {
  return parseResponse<TranscribeResponse>(await fetch("/api/transcribe", { method: "POST", body: formData }));
}

export async function getSavedVoiceProfiles(): Promise<VoiceCloneProfile[]> {
  const data = await parseResponse<{ profiles: VoiceCloneProfile[] }>(
    await fetch("/api/voice-clone/profiles?saved_only=true"),
  );
  return data.profiles || [];
}

export async function cloneFromDrive(driveUrl: string): Promise<VoiceClonePrepareResponse> {
  const formData = new FormData();
  formData.append("drive_url", driveUrl);
  return parseResponse<VoiceClonePrepareResponse>(
    await fetch("/api/voice-clone/clone-from-drive", { method: "POST", body: formData }),
  );
}

export async function saveVoiceProfile(profileId: string, name: string, notes: string): Promise<{ success: boolean; profile: VoiceCloneProfile }> {
  const formData = new FormData();
  formData.append("name", name);
  formData.append("notes", notes);
  return parseResponse<{ success: boolean; profile: VoiceCloneProfile }>(
    await fetch(`/api/voice-clone/profiles/${profileId}/save`, { method: "POST", body: formData }),
  );
}

export async function useSavedVoiceProfile(profileId: string): Promise<VoiceClonePrepareResponse> {
  return parseResponse<VoiceClonePrepareResponse>(
    await fetch(`/api/voice-clone/profiles/${profileId}/use`, { method: "POST" }),
  );
}

export async function generateCloneVoice(formData: FormData): Promise<VoiceCloneGenerateResponse> {
  return parseResponse<VoiceCloneGenerateResponse>(
    await fetch("/api/voice-clone/generate", { method: "POST", body: formData }),
  );
}

export async function submitDonation(formData: FormData): Promise<DonationResponse> {
  return parseResponse<DonationResponse>(await fetch("/api/donations/submit", { method: "POST", body: formData }));
}
