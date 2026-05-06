import edge_tts
import os
import uuid

EDGE_TTS_UPSTREAM_ERROR = (
    "Dịch vụ Edge TTS đang bị chặn hoặc quá tải. "
    "Hệ thống đã thử lại bằng các giọng cùng ngôn ngữ nhưng vẫn chưa tạo được audio. "
    "Hãy thử lại sau vài giây hoặc restart server nếu vừa cập nhật package."
)

VOICE_LIST = [
    {"id": "vi-VN-HoaiMyNeural", "name": "vi-VN-HoaiMyNeural", "label": "HoaiMy · nữ Việt nhẹ nhàng", "lang": "vi", "gender": "Female"},
    {"id": "vi-VN-NamMinhNeural", "name": "vi-VN-NamMinhNeural", "label": "NamMinh · nam Việt rõ chữ", "lang": "vi", "gender": "Male"},
    {"id": "en-US-AriaNeural", "name": "en-US-AriaNeural", "label": "Aria · nữ US đa dụng", "lang": "en", "gender": "Female"},
    {"id": "en-US-AnaNeural", "name": "en-US-AnaNeural", "label": "Ana · nữ US trẻ trung", "lang": "en", "gender": "Female"},
    {"id": "en-US-JennyNeural", "name": "en-US-JennyNeural", "label": "Jenny · nữ US tự nhiên", "lang": "en", "gender": "Female"},
    {"id": "en-US-MichelleNeural", "name": "en-US-MichelleNeural", "label": "Michelle · nữ US bản tin", "lang": "en", "gender": "Female"},
    {"id": "en-US-GuyNeural", "name": "en-US-GuyNeural", "label": "Guy · nam US thân thiện", "lang": "en", "gender": "Male"},
    {"id": "en-GB-SoniaNeural", "name": "en-GB-SoniaNeural", "label": "Sonia · nữ Anh sang", "lang": "en-GB", "gender": "Female"},
    {"id": "en-GB-LibbyNeural", "name": "en-GB-LibbyNeural", "label": "Libby · nữ Anh podcast", "lang": "en-GB", "gender": "Female"},
    {"id": "en-GB-MaisieNeural", "name": "en-GB-MaisieNeural", "label": "Maisie · nữ Anh teen", "lang": "en-GB", "gender": "Female"},
    {"id": "en-GB-RyanNeural", "name": "en-GB-RyanNeural", "label": "Ryan · nam Anh lịch lãm", "lang": "en-GB", "gender": "Male"},
    {"id": "en-AU-NatashaNeural", "name": "en-AU-NatashaNeural", "label": "Natasha · nữ Úc năng lượng", "lang": "en-AU", "gender": "Female"},
    {"id": "en-AU-WilliamNeural", "name": "en-AU-WilliamNeural", "label": "William · nam Úc chắc giọng", "lang": "en-AU", "gender": "Male"},
    {"id": "en-IN-NeerjaNeural", "name": "en-IN-NeerjaNeural", "label": "Neerja · nữ Ấn truyền cảm", "lang": "en-IN", "gender": "Female"},
    {"id": "en-IN-PrabhatNeural", "name": "en-IN-PrabhatNeural", "label": "Prabhat · nam Ấn rõ ràng", "lang": "en-IN", "gender": "Male"},
    {"id": "zh-CN-XiaoxiaoNeural", "name": "zh-CN-XiaoxiaoNeural", "label": "Xiaoxiao · nữ Trung mềm", "lang": "zh", "gender": "Female"},
    {"id": "zh-CN-XiaoyiNeural", "name": "zh-CN-XiaoyiNeural", "label": "Xiaoyi · nữ Trung trẻ", "lang": "zh", "gender": "Female"},
    {"id": "zh-CN-YunxiNeural", "name": "zh-CN-YunxiNeural", "label": "Yunxi · nam Trung tự nhiên", "lang": "zh", "gender": "Male"},
    {"id": "zh-CN-YunjianNeural", "name": "zh-CN-YunjianNeural", "label": "Yunjian · nam Trung mạnh", "lang": "zh", "gender": "Male"},
    {"id": "ja-JP-NanamiNeural", "name": "ja-JP-NanamiNeural", "label": "Nanami · nữ Nhật anime nhẹ", "lang": "ja", "gender": "Female"},
    {"id": "ja-JP-KeitaNeural", "name": "ja-JP-KeitaNeural", "label": "Keita · nam Nhật rõ", "lang": "ja", "gender": "Male"},
    {"id": "ko-KR-SunHiNeural", "name": "ko-KR-SunHiNeural", "label": "SunHi · nữ Hàn sáng", "lang": "ko", "gender": "Female"},
    {"id": "ko-KR-InJoonNeural", "name": "ko-KR-InJoonNeural", "label": "InJoon · nam Hàn ấm", "lang": "ko", "gender": "Male"},
    {"id": "fr-FR-DeniseNeural", "name": "fr-FR-DeniseNeural", "label": "Denise · nữ Pháp thanh lịch", "lang": "fr", "gender": "Female"},
    {"id": "fr-FR-EloiseNeural", "name": "fr-FR-EloiseNeural", "label": "Eloise · nữ Pháp trẻ", "lang": "fr", "gender": "Female"},
    {"id": "fr-FR-HenriNeural", "name": "fr-FR-HenriNeural", "label": "Henri · nam Pháp trầm", "lang": "fr", "gender": "Male"},
    {"id": "es-ES-ElviraNeural", "name": "es-ES-ElviraNeural", "label": "Elvira · nữ Tây Ban Nha vui", "lang": "es", "gender": "Female"},
    {"id": "es-ES-AlvaroNeural", "name": "es-ES-AlvaroNeural", "label": "Alvaro · nam Tây Ban Nha rõ", "lang": "es", "gender": "Male"},
    {"id": "de-DE-KatjaNeural", "name": "de-DE-KatjaNeural", "label": "Katja · nữ Đức chuyên nghiệp", "lang": "de", "gender": "Female"},
    {"id": "de-DE-ConradNeural", "name": "de-DE-ConradNeural", "label": "Conrad · nam Đức tin cậy", "lang": "de", "gender": "Male"},
    {"id": "it-IT-ElsaNeural", "name": "it-IT-ElsaNeural", "label": "Elsa · nữ Ý mềm", "lang": "it", "gender": "Female"},
    {"id": "it-IT-DiegoNeural", "name": "it-IT-DiegoNeural", "label": "Diego · nam Ý có lực", "lang": "it", "gender": "Male"},
    {"id": "pt-BR-FranciscaNeural", "name": "pt-BR-FranciscaNeural", "label": "Francisca · nữ Brazil sống động", "lang": "pt", "gender": "Female"},
    {"id": "pt-BR-AntonioNeural", "name": "pt-BR-AntonioNeural", "label": "Antonio · nam Brazil chắc", "lang": "pt", "gender": "Male"},
    {"id": "th-TH-PremwadeeNeural", "name": "th-TH-PremwadeeNeural", "label": "Premwadee · nữ Thái nhẹ", "lang": "th", "gender": "Female"},
    {"id": "th-TH-NiwatNeural", "name": "th-TH-NiwatNeural", "label": "Niwat · nam Thái rõ", "lang": "th", "gender": "Male"},
    {"id": "id-ID-GadisNeural", "name": "id-ID-GadisNeural", "label": "Gadis · nữ Indonesia thân thiện", "lang": "id", "gender": "Female"},
    {"id": "id-ID-ArdiNeural", "name": "id-ID-ArdiNeural", "label": "Ardi · nam Indonesia rõ", "lang": "id", "gender": "Male"},
]


def is_upstream_tts_error(exc: Exception) -> bool:
    message = str(exc)
    return "403" in message or "Invalid response status" in message or "No audio was received" in message


def get_voice_lang(voice_id: str) -> str:
    for voice in VOICE_LIST:
        if voice["id"] == voice_id:
            return voice["lang"]
    return "vi"


def get_fallback_voice_ids(voice_id: str) -> list[str]:
    voice_lang = get_voice_lang(voice_id)
    candidates = [voice_id, voice_id]
    candidates.extend(voice["id"] for voice in VOICE_LIST if voice["lang"] == voice_lang and voice["id"] != voice_id)

    unique_candidates = []
    for candidate in candidates:
        if candidate not in unique_candidates:
            unique_candidates.append(candidate)
    return unique_candidates


async def synthesize_once(text: str, voice_id: str, rate: str, pitch: str, volume: str, output_dir: str) -> dict:
    filename = f"tts_{uuid.uuid4().hex[:8]}.mp3"
    filepath = os.path.join(str(output_dir), filename)
    communicate = edge_tts.Communicate(text=text, voice=voice_id, rate=rate, pitch=pitch, volume=volume)
    await communicate.save(filepath)

    if not os.path.exists(filepath) or os.path.getsize(filepath) == 0:
        raise RuntimeError("No audio was received")

    return {
        "filepath": filepath,
        "filename": filename,
        "file_size_kb": round(os.path.getsize(filepath) / 1024, 1),
        "voice": voice_id,
    }


async def synthesize_tts(text: str, voice_id: str, rate: str, pitch: str, volume: str, output_dir: str, style: str = "") -> dict:
    last_error = None

    for candidate_voice_id in get_fallback_voice_ids(voice_id):
        try:
            result = await synthesize_once(text, candidate_voice_id, rate, pitch, volume, output_dir)
            return {
                **result,
                "char_count": len(text),
                "requested_voice": voice_id,
                "fallback_used": candidate_voice_id != voice_id,
                "style": style.strip(),
            }
        except Exception as exc:
            last_error = exc
            if not is_upstream_tts_error(exc):
                raise

    raise RuntimeError(EDGE_TTS_UPSTREAM_ERROR) from last_error


def get_voices_by_lang(lang: str = None) -> list:
    if lang:
        return [v for v in VOICE_LIST if v["lang"] == lang]
    return VOICE_LIST


def get_all_languages() -> list:
    seen = set()
    langs = []
    for voice in VOICE_LIST:
        if voice["lang"] not in seen:
            seen.add(voice["lang"])
            langs.append(voice["lang"])
    return langs


class TTSService:
    @property
    def available(self) -> bool:
        return True

    def get_voices(self) -> list:
        return VOICE_LIST

    async def synthesize(self, text: str, voice: str, rate: str, pitch: str, volume: str, style: str = "") -> dict:
        from app.config import OUTPUT_DIR

        return await synthesize_tts(text, voice, rate, pitch, volume, str(OUTPUT_DIR), style=style)


tts_service = TTSService()
