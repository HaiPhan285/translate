#!/usr/bin/env python3
"""
LinguaLive Backend Server
Free, zero-API-key real-time YouTube livestream translator.
Uses yt-dlp + imageio-ffmpeg + faster-whisper + MyMemory free translation API.
Serves static web assets AND streams live translated captions over SSE (/api/events).
"""

import html
import json
import mimetypes
import os
import queue
import re
import shutil
import signal
import subprocess
import sys
import threading
import time
import urllib.parse
import urllib.request
from collections import OrderedDict
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

ROOT_DIR = Path(__file__).resolve().parent
PORT = int(os.environ.get("PORT", "8000"))
HOST = os.environ.get("HOST", "127.0.0.1")

SAMPLE_RATE = 16000
BYTES_PER_SAMPLE = 2  # int16 PCM
FRAME_SECONDS = 0.2
FRAME_BYTES = int(SAMPLE_RATE * BYTES_PER_SAMPLE * FRAME_SECONDS)
STEP_SECONDS = float(os.environ.get("STEP_SECONDS", "1.2"))
MAX_UTTERANCE_SECONDS = float(os.environ.get("MAX_UTTERANCE_SECONDS", "6.0"))
SILENCE_FINALIZE_SECONDS = float(os.environ.get("SILENCE_FINALIZE_SECONDS", "0.7"))
MAX_QUEUE_FRAMES = int(float(os.environ.get("MAX_LAG_SECONDS", "8.0")) / FRAME_SECONDS)
SILENCE_RMS = float(os.environ.get("SILENCE_RMS", "0.005"))
LEAD_IN_FRAMES = 1  # Keep 0.2s pre-roll so word onsets are not clipped
TRANSLATE_TIMEOUT = float(os.environ.get("TRANSLATE_TIMEOUT", "3.5"))
TRANSLATE_CACHE_SIZE = 500
DEFAULT_WHISPER_MODEL = os.environ.get("WHISPER_MODEL", "base")
USE_WHISPER_TRANSLATE_OFFLINE = os.environ.get("WHISPER_TRANSLATE", "0") == "1"

# Find ffmpeg binary (bundled via imageio-ffmpeg if system ffmpeg isn't installed)
def get_ffmpeg_path() -> str:
    sys_ffmpeg = shutil.which("ffmpeg")
    if sys_ffmpeg:
        return sys_ffmpeg
    try:
        import imageio_ffmpeg
        return imageio_ffmpeg.get_ffmpeg_exe()
    except Exception:
        return "ffmpeg"


def get_ytdlp_cmd() -> list[str]:
    sys_ytdlp = shutil.which("yt-dlp")
    if sys_ytdlp:
        return [sys_ytdlp]
    return [sys.executable, "-m", "yt_dlp"]


FFMPEG_BIN = get_ffmpeg_path()
YTDLP_CMD = get_ytdlp_cmd()


_TRANSLATE_CACHE: OrderedDict[tuple[str, str, str], str] = OrderedDict()
_TRANSLATE_LOCK = threading.Lock()
_SPACE_RE = re.compile(r"\s+")
_REPEAT_PHRASE_RE = re.compile(r"\b(\w+(?:\s+\w+){0,3})(?:\s+\1\b){2,}", re.IGNORECASE)


def clean_transcript(text: str) -> str:
    """Normalize whitespace and collapse obvious Whisper repetition loops."""
    cleaned = _SPACE_RE.sub(" ", (text or "").strip())
    if not cleaned:
        return ""
    cleaned = _REPEAT_PHRASE_RE.sub(r"\1", cleaned)
    if cleaned.strip(".,!?;:-–—…\"' ") == "":
        return ""
    return cleaned.strip()


def _translate_with_gtx(text: str, source_lang: str, target_lang: str) -> str | None:
    """Translate text using the free, no-key Google Translate gtx endpoint."""
    src = "auto" if not source_lang or source_lang == "auto" else source_lang
    tgt = target_lang or "en"
    params = urllib.parse.urlencode(
        {"client": "gtx", "sl": src, "tl": tgt, "dt": "t", "q": text}
    )
    url = f"https://translate.googleapis.com/translate_a/single?{params}"
    req = urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0"})
    try:
        with urllib.request.urlopen(req, timeout=TRANSLATE_TIMEOUT) as resp:
            data = json.loads(resp.read().decode("utf-8"))
            if isinstance(data, list) and data and isinstance(data[0], list):
                parts = [seg[0] for seg in data[0] if isinstance(seg, list) and seg and seg[0]]
                joined = "".join(parts).strip()
                if joined:
                    return joined
    except Exception as exc:
        print(f"[translate] GTX error: {exc}", flush=True)
    return None


def _translate_with_mymemory(text: str, source_lang: str, target_lang: str) -> str | None:
    """Fallback free translation using MyMemory API (ignores quota warnings)."""
    src = "autodetect" if not source_lang or source_lang == "auto" else source_lang
    tgt = target_lang or "en"
    params = urllib.parse.urlencode({"q": text, "langpair": f"{src}|{tgt}"})
    url = f"https://api.mymemory.translated.net/get?{params}"
    req = urllib.request.Request(url, headers={"User-Agent": "LinguaLive/1.0"})
    try:
        with urllib.request.urlopen(req, timeout=TRANSLATE_TIMEOUT) as resp:
            data = json.loads(resp.read().decode("utf-8"))
            status = int(data.get("responseStatus") or 200)
            translated = (data.get("responseData", {}).get("translatedText") or "").strip()
            if status != 200 or not translated or "MYMEMORY WARNING" in translated.upper():
                return None
            return html.unescape(translated).strip()
    except Exception as exc:
        print(f"[translate] MyMemory error: {exc}", flush=True)
    return None


def translate_free(text: str, source_lang: str, target_lang: str) -> str:
    """Translate text for free with LRU caching: Google gtx primary, MyMemory fallback."""
    cleaned = text.strip()
    if not cleaned:
        return ""

    src = "autodetect" if not source_lang or source_lang == "auto" else source_lang
    tgt = target_lang or "en"
    if src != "autodetect" and src.split("-")[0] == tgt.split("-")[0]:
        return cleaned

    cache_key = (src, tgt, cleaned.lower())
    with _TRANSLATE_LOCK:
        cached = _TRANSLATE_CACHE.get(cache_key)
        if cached is not None:
            _TRANSLATE_CACHE.move_to_end(cache_key)
            return cached

    result = _translate_with_gtx(cleaned, source_lang, tgt) or _translate_with_mymemory(
        cleaned, source_lang, tgt
    )
    if result:
        with _TRANSLATE_LOCK:
            _TRANSLATE_CACHE[cache_key] = result
            _TRANSLATE_CACHE.move_to_end(cache_key)
            while len(_TRANSLATE_CACHE) > TRANSLATE_CACHE_SIZE:
                _TRANSLATE_CACHE.popitem(last=False)
        return result

    return cleaned


def lookup_cached_translation(text: str, source_lang: str, target_lang: str) -> str | None:
    cleaned = text.strip()
    if not cleaned:
        return ""
    src = "autodetect" if not source_lang or source_lang == "auto" else source_lang
    tgt = target_lang or "en"
    if src != "autodetect" and src.split("-")[0] == tgt.split("-")[0]:
        return cleaned
    with _TRANSLATE_LOCK:
        return _TRANSLATE_CACHE.get((src, tgt, cleaned.lower()))


class LiveTranslatorEngine:
    def __init__(self):
        self.lock = threading.Lock()
        self.subscribers: list[queue.Queue] = []
        self.model = None
        self.model_name = None
        self.running = False
        self.ffmpeg_proc: subprocess.Popen | None = None
        self.worker_thread: threading.Thread | None = None
        self.stop_event = threading.Event()
        self.source_lang = "auto"
        self.target_lang = "es"
        self.current_url = ""
        self.start_time = 0.0
        self.status_state = "idle"
        self.status_message = "Ready"
        self.seq = 0
        self.last_final_text = ""
        self.last_partial_text = ""
        self.current_caption_id: int | None = None
        self.current_caption_sec = 0.0
        self.audio_queue: queue.Queue[bytes] = queue.Queue(maxsize=MAX_QUEUE_FRAMES)
        self.translate_queue: queue.Queue[dict] = queue.Queue(maxsize=40)
        self.translate_thread: threading.Thread | None = None
        self.reader_thread: threading.Thread | None = None
        self.latest_partial_seq: dict[int, int] = {}
        self.translate_seq = 0
        self.translate_lock = threading.Lock()

    def subscribe(self) -> queue.Queue:
        q: queue.Queue = queue.Queue(maxsize=100)
        with self.lock:
            self.subscribers.append(q)
        return q

    def unsubscribe(self, q: queue.Queue):
        with self.lock:
            if q in self.subscribers:
                self.subscribers.remove(q)

    def broadcast(self, event: str, payload: dict):
        data = json.dumps(payload, ensure_ascii=False)
        msg = f"event: {event}\ndata: {data}\n\n"
        with self.lock:
            dead = []
            for q in self.subscribers:
                try:
                    q.put_nowait(msg)
                except queue.Full:
                    dead.append(q)
            for q in dead:
                self.subscribers.remove(q)

    def set_status(self, state: str, message: str):
        self.status_state = state
        self.status_message = message
        print(f"[engine] {state}: {message}", flush=True)
        self.broadcast("status", {"state": state, "message": message})

    def ensure_model(self, model_name: str = "tiny"):
        if self.model is not None and self.model_name == model_name:
            return self.model
        from faster_whisper import WhisperModel

        self.set_status("loading_model", f"Loading free Whisper '{model_name}' model (first run downloads once)…")
        self.model = WhisperModel(model_name, device="cpu", compute_type="int8")
        self.model_name = model_name
        return self.model

    def update_langs(self, source_lang: str, target_lang: str):
        self.source_lang = source_lang or "auto"
        self.target_lang = target_lang or "es"

    def resolve_stream_url(self, url: str) -> str:
        cmd = YTDLP_CMD + [
            "--no-playlist",
            "--no-warnings",
            "-f",
            "bestaudio/best",
            "-g",
            url,
        ]
        proc = subprocess.run(cmd, capture_output=True, text=True, timeout=30)
        if proc.returncode != 0:
            err = (proc.stderr or proc.stdout or "yt-dlp failed").strip().splitlines()[-1]
            raise RuntimeError(err)
        lines = [ln.strip() for ln in proc.stdout.splitlines() if ln.strip().startswith("http")]
        if not lines:
            raise RuntimeError("Could not extract an audio stream URL from YouTube.")
        return lines[0]

    def _clear_queue(self, q: queue.Queue):
        while True:
            try:
                q.get_nowait()
            except queue.Empty:
                break

    def stop(self):
        self.stop_event.set()
        proc = self.ffmpeg_proc
        self.ffmpeg_proc = None
        if proc is not None and proc.poll() is None:
            try:
                proc.terminate()
                proc.wait(timeout=3)
            except Exception:
                try:
                    proc.kill()
                except Exception:
                    pass
        self._clear_queue(self.audio_queue)
        self._clear_queue(self.translate_queue)
        self.current_caption_id = None
        self.last_partial_text = ""
        self.running = False
        self.set_status("idle", "Live translation stopped.")

    def start(self, url: str, source_lang: str, target_lang: str, model_name: str = "tiny"):
        self.stop()
        self.stop_event = threading.Event()
        self.source_lang = source_lang or "auto"
        self.target_lang = target_lang or "es"
        self.current_url = url.strip()
        self.start_time = time.time()
        self.last_final_text = ""
        self.last_partial_text = ""
        self.current_caption_id = None
        self.current_caption_sec = 0.0
        with self.translate_lock:
            self.latest_partial_seq.clear()
        self.running = True

        self.translate_thread = threading.Thread(
            target=self._translate_loop,
            args=(self.stop_event,),
            daemon=True,
        )
        self.translate_thread.start()

        self.worker_thread = threading.Thread(
            target=self._run_loop,
            args=(self.current_url, model_name, self.stop_event),
            daemon=True,
        )
        self.worker_thread.start()

    def _enqueue_translation(
        self,
        caption_id: int,
        text: str,
        detected: str,
        target_lang: str,
        sec: float,
        is_final: bool,
        time_ms: int,
    ):
        with self.translate_lock:
            self.translate_seq += 1
            req_seq = self.translate_seq
            self.latest_partial_seq[caption_id] = req_seq
        job = {
            "req_seq": req_seq,
            "id": caption_id,
            "text": text,
            "detected": detected,
            "targetLang": target_lang,
            "sec": sec,
            "timeMs": time_ms,
            "isFinal": is_final,
        }
        try:
            self.translate_queue.put_nowait(job)
        except queue.Full:
            # Drop oldest queued translation job to stay live
            try:
                self.translate_queue.get_nowait()
            except queue.Empty:
                pass
            try:
                self.translate_queue.put_nowait(job)
            except queue.Full:
                pass

    def _translate_loop(self, stop_event: threading.Event):
        while not stop_event.is_set():
            try:
                job = self.translate_queue.get(timeout=0.3)
            except queue.Empty:
                continue
            if stop_event.is_set():
                break

            caption_id = job["id"]
            req_seq = job["req_seq"]
            is_final = job["isFinal"]

            # Skip stale partial jobs that were superseded by newer speech
            if not is_final:
                with self.translate_lock:
                    if self.latest_partial_seq.get(caption_id) != req_seq:
                        continue

            translated = translate_free(job["text"], job["detected"], job["targetLang"])

            if not is_final:
                with self.translate_lock:
                    if self.latest_partial_seq.get(caption_id) != req_seq:
                        continue

            self.broadcast(
                "caption",
                {
                    "id": caption_id,
                    "original": job["text"],
                    "translated": translated,
                    "lang": job["detected"],
                    "targetLang": job["targetLang"],
                    "sec": job["sec"],
                    "timeMs": job.get("timeMs"),
                    "isFinal": is_final,
                },
            )

            if is_final:
                with self.translate_lock:
                    if self.latest_partial_seq.get(caption_id) == req_seq:
                        self.latest_partial_seq.pop(caption_id, None)

    def _audio_reader_loop(self, proc: subprocess.Popen, stop_event: threading.Event, err_holder: list[str]):
        buf = bytearray()
        dropped = 0
        try:
            while not stop_event.is_set():
                data = proc.stdout.read(FRAME_BYTES) if proc.stdout else b""
                if not data:
                    if proc.poll() is not None:
                        stderr_msg = ""
                        if proc.stderr:
                            stderr_msg = proc.stderr.read().decode("utf-8", errors="ignore").strip()
                        if stderr_msg and not stop_event.is_set():
                            err_holder.append(f"Audio stream ended: {stderr_msg.splitlines()[-1]}")
                        break
                    time.sleep(0.02)
                    continue

                buf.extend(data)
                while len(buf) >= FRAME_BYTES:
                    frame = bytes(buf[:FRAME_BYTES])
                    del buf[:FRAME_BYTES]
                    if self.audio_queue.full():
                        try:
                            self.audio_queue.get_nowait()
                            dropped += 1
                            if dropped % 10 == 1:
                                print(f"[engine] Dropped stale audio frame to stay live (total={dropped})", flush=True)
                        except queue.Empty:
                            pass
                    try:
                        self.audio_queue.put_nowait(frame)
                    except queue.Full:
                        pass
        finally:
            # Sentinel to wake consumer when stream ends
            try:
                self.audio_queue.put_nowait(b"")
            except queue.Full:
                pass

    def _run_loop(self, url: str, model_name: str, stop_event: threading.Event):
        import numpy as np

        try:
            self.set_status("extracting", "Extracting live audio stream from YouTube…")
            audio_url = self.resolve_stream_url(url)
            if stop_event.is_set():
                return

            model = self.ensure_model(model_name)
            if stop_event.is_set():
                return

            ffmpeg_cmd = [
                FFMPEG_BIN,
                "-hide_banner",
                "-loglevel",
                "error",
                "-re",
                "-fflags",
                "nobuffer",
                "-flags",
                "low_delay",
                "-reconnect",
                "1",
                "-reconnect_streamed",
                "1",
                "-reconnect_delay_max",
                "5",
                "-analyzeduration",
                "500000",
                "-probesize",
                "262144",
                "-i",
                audio_url,
                "-vn",
                "-ac",
                "1",
                "-ar",
                str(SAMPLE_RATE),
                "-f",
                "s16le",
                "pipe:1",
            ]

            self.set_status(
                "listening",
                f"Live streaming ({STEP_SECONDS:.1f}s smooth updates, auto-sync)…",
            )
            proc = subprocess.Popen(
                ffmpeg_cmd,
                stdout=subprocess.PIPE,
                stderr=subprocess.PIPE,
                bufsize=FRAME_BYTES * 8,
            )
            self.ffmpeg_proc = proc

            err_holder: list[str] = []
            self.reader_thread = threading.Thread(
                target=self._audio_reader_loop,
                args=(proc, stop_event, err_holder),
                daemon=True,
            )
            self.reader_thread.start()

            utterance_frames: list[np.ndarray] = []
            pre_roll: list[np.ndarray] = []
            speech_active = False
            silence_seconds = 0.0
            utterance_seconds = 0.0
            last_emit_time = 0.0
            new_speech_since_emit = False
            min_partial_frames = max(3, int(0.6 / FRAME_SECONDS))
            total_frames = 0
            stream_started = False
            utterance_start_sec = 0.0
            utterance_start_time_ms = int(time.time() * 1000)
            current_caption_time_ms = utterance_start_time_ms

            def transcribe_and_emit(is_final: bool):
                nonlocal last_emit_time, new_speech_since_emit, current_caption_time_ms
                if not utterance_frames:
                    return
                audio = np.concatenate(utterance_frames)
                rms = float(np.sqrt(np.mean(audio * audio)))
                if rms < SILENCE_RMS * 0.7:
                    return

                lang_arg = None
                if self.source_lang and self.source_lang != "auto":
                    lang_arg = self.source_lang.split("-")[0]

                target_lang = self.target_lang or "es"
                # Default to transcribe + free Google gtx for highest accuracy and exact original text.
                # Set WHISPER_TRANSLATE=1 to force offline Whisper-only English translation.
                use_whisper_translate = (
                    USE_WHISPER_TRANSLATE_OFFLINE
                    and target_lang.split("-")[0] == "en"
                    and (lang_arg is None or lang_arg != "en")
                    and not str(model_name).endswith(".en")
                )

                segments, info = model.transcribe(
                    audio,
                    language=lang_arg,
                    task="translate" if use_whisper_translate else "transcribe",
                    beam_size=3 if is_final else 1,
                    best_of=3 if is_final else 1,
                    temperature=0.0,
                    vad_filter=is_final,
                    vad_parameters={"min_silence_duration_ms": 350} if is_final else None,
                    without_timestamps=True,
                    initial_prompt=self.last_final_text[-180:] if self.last_final_text else None,
                    condition_on_previous_text=False,
                )

                raw_text = " ".join(seg.text.strip() for seg in segments if seg.text.strip())
                text = clean_transcript(raw_text)
                last_emit_time = time.monotonic()
                new_speech_since_emit = False

                if not text or len(text) < 2:
                    return

                # Skip duplicate final line
                if is_final and text.lower() == self.last_final_text.lower():
                    self.current_caption_id = None
                    self.last_partial_text = ""
                    return

                # Skip unchanged partial line
                if not is_final and text.lower() == self.last_partial_text.lower():
                    return

                if self.current_caption_id is None:
                    self.seq += 1
                    self.current_caption_id = self.seq
                    self.current_caption_sec = round(utterance_start_sec, 1)
                    current_caption_time_ms = utterance_start_time_ms

                caption_id = self.current_caption_id
                sec = self.current_caption_sec
                time_ms = current_caption_time_ms
                detected = getattr(info, "language", None) or self.source_lang

                # If Whisper already translated directly to English, emit immediately with zero API call
                if use_whisper_translate:
                    self.broadcast(
                        "caption",
                        {
                            "id": caption_id,
                            "original": f"[{detected}]" if detected and detected != "en" else text,
                            "translated": text,
                            "lang": detected,
                            "targetLang": target_lang,
                            "sec": sec,
                            "timeMs": time_ms,
                            "isFinal": is_final,
                        },
                    )
                    if is_final:
                        self.last_final_text = text
                        self.last_partial_text = ""
                        self.current_caption_id = None
                    else:
                        self.last_partial_text = text
                    return

                # Emit instantly if cached (or show original smoothly while translation runs async)
                cached = lookup_cached_translation(text, detected, target_lang)
                if cached is not None:
                    self.broadcast(
                        "caption",
                        {
                            "id": caption_id,
                            "original": text,
                            "translated": cached,
                            "lang": detected,
                            "targetLang": target_lang,
                            "sec": sec,
                            "timeMs": time_ms,
                            "isFinal": is_final,
                        },
                    )
                else:
                    # Send immediate source/original update for partial responsiveness, then async translation
                    if not is_final:
                        self.broadcast(
                            "caption",
                            {
                                "id": caption_id,
                                "original": text,
                                "translated": text,
                                "lang": detected,
                                "targetLang": target_lang,
                                "sec": sec,
                                "timeMs": time_ms,
                                "isFinal": False,
                                "translating": True,
                            },
                        )
                    self._enqueue_translation(caption_id, text, detected, target_lang, sec, is_final, time_ms)

                if is_final:
                    self.last_final_text = text
                    self.last_partial_text = ""
                    self.current_caption_id = None
                else:
                    self.last_partial_text = text

            while not stop_event.is_set():
                try:
                    frame_bytes = self.audio_queue.get(timeout=0.3)
                except queue.Empty:
                    # If speech went quiet for a bit, finalize cleanly
                    if speech_active and utterance_frames and (time.monotonic() - last_emit_time) >= SILENCE_FINALIZE_SECONDS:
                        transcribe_and_emit(is_final=True)
                        utterance_frames.clear()
                        speech_active = False
                        silence_seconds = 0.0
                        utterance_seconds = 0.0
                    continue

                if frame_bytes == b"":
                    # Stream ended
                    if speech_active and utterance_frames:
                        transcribe_and_emit(is_final=True)
                    if err_holder:
                        raise RuntimeError(err_holder[0])
                    break

                if not stream_started:
                    stream_started = True
                    self.start_time = time.time()

                frame = np.frombuffer(frame_bytes, dtype=np.int16).astype(np.float32) / 32768.0
                rms = float(np.sqrt(np.mean(frame * frame)))
                is_speech = rms >= SILENCE_RMS
                frame_sec = total_frames * FRAME_SECONDS
                total_frames += 1

                if not speech_active:
                    if is_speech:
                        speech_active = True
                        utterance_start_sec = max(0.0, frame_sec - len(pre_roll) * FRAME_SECONDS)
                        utterance_start_time_ms = int(time.time() * 1000)
                        utterance_frames = list(pre_roll)
                        utterance_frames.append(frame)
                        utterance_seconds = len(utterance_frames) * FRAME_SECONDS
                        silence_seconds = 0.0
                        new_speech_since_emit = True
                        last_emit_time = time.monotonic()
                    else:
                        pre_roll.append(frame)
                        if len(pre_roll) > LEAD_IN_FRAMES:
                            pre_roll.pop(0)
                    continue

                utterance_frames.append(frame)
                utterance_seconds += FRAME_SECONDS

                if is_speech:
                    silence_seconds = 0.0
                    new_speech_since_emit = True
                else:
                    silence_seconds += FRAME_SECONDS

                now = time.monotonic()
                should_finalize = (
                    (silence_seconds >= SILENCE_FINALIZE_SECONDS and len(utterance_frames) >= min_partial_frames)
                    or utterance_seconds >= MAX_UTTERANCE_SECONDS
                )

                if should_finalize:
                    transcribe_and_emit(is_final=True)
                    pre_roll = utterance_frames[-LEAD_IN_FRAMES:] if utterance_frames else []
                    utterance_frames.clear()
                    speech_active = False
                    silence_seconds = 0.0
                    utterance_seconds = 0.0
                elif (
                    new_speech_since_emit
                    and len(utterance_frames) >= min_partial_frames
                    and (now - last_emit_time) >= STEP_SECONDS
                ):
                    transcribe_and_emit(is_final=False)

            if not stop_event.is_set():
                self.set_status("idle", "Stream ended.")
        except Exception as exc:
            if not stop_event.is_set():
                print(f"[engine] ERROR: {exc}", flush=True)
                self.broadcast("error", {"message": str(exc)})
                self.set_status("error", f"Error: {exc}")
        finally:
            self.running = False
            if self.ffmpeg_proc and self.ffmpeg_proc.poll() is None:
                try:
                    self.ffmpeg_proc.terminate()
                except Exception:
                    pass
            self.ffmpeg_proc = None


ENGINE = LiveTranslatorEngine()


class LinguaLiveHandler(SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(ROOT_DIR), **kwargs)

    def log_message(self, format, *args):
        # Quiet static file logs, keep errors
        if args and str(args[0]).startswith("GET /api/"):
            return
        sys.stderr.write(f"[http] {self.address_string()} - {format % args}\n")

    def _send_json(self, code: int, payload: dict):
        body = json.dumps(payload, ensure_ascii=False).encode("utf-8")
        self.send_response(code)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        self.wfile.write(body)

    def _read_json(self) -> dict:
        length = int(self.headers.get("Content-Length", "0"))
        if length <= 0:
            return {}
        raw = self.rfile.read(length)
        return json.loads(raw.decode("utf-8"))

    def do_GET(self):
        parsed = urllib.parse.urlparse(self.path)
        if parsed.path == "/api/health":
            self._send_json(
                200,
                {
                    "ok": True,
                    "running": ENGINE.running,
                    "state": ENGINE.status_state,
                    "message": ENGINE.status_message,
                    "ffmpeg": FFMPEG_BIN,
                    "model": ENGINE.model_name or "tiny",
                },
            )
            return

        if parsed.path == "/api/events":
            self.send_response(200)
            self.send_header("Content-Type", "text/event-stream; charset=utf-8")
            self.send_header("Cache-Control", "no-cache")
            self.send_header("Connection", "keep-alive")
            self.send_header("X-Accel-Buffering", "no")
            self.end_headers()

            q = ENGINE.subscribe()
            try:
                init_payload = json.dumps(
                    {"state": ENGINE.status_state, "message": ENGINE.status_message}
                )
                self.wfile.write(f"event: status\ndata: {init_payload}\n\n".encode("utf-8"))
                self.wfile.flush()

                while True:
                    try:
                        msg = q.get(timeout=15)
                        self.wfile.write(msg.encode("utf-8"))
                        self.wfile.flush()
                    except queue.Empty:
                        self.wfile.write(b": keepalive\n\n")
                        self.wfile.flush()
            except (BrokenPipeError, ConnectionResetError, OSError):
                pass
            finally:
                ENGINE.unsubscribe(q)
            return

        super().do_GET()

    def do_POST(self):
        parsed = urllib.parse.urlparse(self.path)
        if parsed.path == "/api/start":
            try:
                body = self._read_json()
                url = (body.get("url") or "").strip()
                if not url:
                    self._send_json(400, {"ok": False, "error": "Missing YouTube URL"})
                    return
                source_lang = body.get("sourceLang", "auto")
                target_lang = body.get("targetLang", "es")
                model_name = body.get("model") or DEFAULT_WHISPER_MODEL
                ENGINE.start(url, source_lang, target_lang, model_name=model_name)
                self._send_json(200, {"ok": True, "state": "starting"})
            except Exception as exc:
                self._send_json(500, {"ok": False, "error": str(exc)})
            return

        if parsed.path == "/api/stop":
            ENGINE.stop()
            self._send_json(200, {"ok": True, "state": "idle"})
            return

        if parsed.path == "/api/lang":
            try:
                body = self._read_json()
                ENGINE.update_langs(
                    body.get("sourceLang", ENGINE.source_lang),
                    body.get("targetLang", ENGINE.target_lang),
                )
                self._send_json(200, {"ok": True})
            except Exception as exc:
                self._send_json(500, {"ok": False, "error": str(exc)})
            return

        self._send_json(404, {"ok": False, "error": "Not found"})


def main():
    mimetypes.add_type("application/javascript", ".js")
    server = ThreadingHTTPServer((HOST, PORT), LinguaLiveHandler)
    print(f"LinguaLive server running at http://{HOST}:{PORT}", flush=True)
    print(f"Using ffmpeg: {FFMPEG_BIN}", flush=True)
    print(f"Using yt-dlp: {' '.join(YTDLP_CMD)}", flush=True)

    def handle_sig(sig, frame):
        ENGINE.stop()
        sys.exit(0)

    signal.signal(signal.SIGINT, handle_sig)
    signal.signal(signal.SIGTERM, handle_sig)
    server.serve_forever()


if __name__ == "__main__":
    main()
