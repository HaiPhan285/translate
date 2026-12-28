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
import shutil
import signal
import subprocess
import sys
import threading
import time
import urllib.parse
import urllib.request
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

ROOT_DIR = Path(__file__).resolve().parent
PORT = int(os.environ.get("PORT", "8000"))
HOST = os.environ.get("HOST", "127.0.0.1")

SAMPLE_RATE = 16000
BYTES_PER_SAMPLE = 2  # int16 PCM
CHUNK_SECONDS = float(os.environ.get("CHUNK_SECONDS", "4.0"))
CHUNK_BYTES = int(SAMPLE_RATE * BYTES_PER_SAMPLE * CHUNK_SECONDS)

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


def translate_free(text: str, source_lang: str, target_lang: str) -> str:
    """Translate text for free using MyMemory API (no API key required)."""
    cleaned = text.strip()
    if not cleaned:
        return ""

    src = "autodetect" if not source_lang or source_lang == "auto" else source_lang
    tgt = target_lang or "en"
    if src != "autodetect" and src.split("-")[0] == tgt.split("-")[0]:
        return cleaned

    params = urllib.parse.urlencode({"q": cleaned, "langpair": f"{src}|{tgt}"})
    url = f"https://api.mymemory.translated.net/get?{params}"
    req = urllib.request.Request(url, headers={"User-Agent": "LinguaLive/1.0"})
    try:
        with urllib.request.urlopen(req, timeout=10) as resp:
            data = json.loads(resp.read().decode("utf-8"))
            translated = data.get("responseData", {}).get("translatedText", "")
            if translated:
                return html.unescape(translated)
    except Exception as exc:
        print(f"[translate] MyMemory error: {exc}", flush=True)

    return cleaned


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
        self.last_text = ""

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
        self.running = False
        self.set_status("idle", "Live translation stopped.")

    def start(self, url: str, source_lang: str, target_lang: str, model_name: str = "tiny"):
        self.stop()
        self.stop_event = threading.Event()
        self.source_lang = source_lang or "auto"
        self.target_lang = target_lang or "es"
        self.current_url = url.strip()
        self.start_time = time.time()
        self.last_text = ""
        self.running = True

        self.worker_thread = threading.Thread(
            target=self._run_loop,
            args=(self.current_url, model_name),
            daemon=True,
        )
        self.worker_thread.start()

    def _run_loop(self, url: str, model_name: str):
        import numpy as np

        try:
            self.set_status("extracting", "Extracting live audio stream from YouTube…")
            audio_url = self.resolve_stream_url(url)
            if self.stop_event.is_set():
                return

            model = self.ensure_model(model_name)
            if self.stop_event.is_set():
                return

            ffmpeg_cmd = [
                FFMPEG_BIN,
                "-hide_banner",
                "-loglevel",
                "error",
                "-reconnect",
                "1",
                "-reconnect_streamed",
                "1",
                "-reconnect_delay_max",
                "5",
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

            self.set_status("listening", f"Live translating stream audio ({CHUNK_SECONDS:.0f}s chunks)…")
            proc = subprocess.Popen(
                ffmpeg_cmd,
                stdout=subprocess.PIPE,
                stderr=subprocess.PIPE,
                bufsize=CHUNK_BYTES,
            )
            self.ffmpeg_proc = proc

            buf = bytearray()
            while not self.stop_event.is_set():
                data = proc.stdout.read(4096) if proc.stdout else b""
                if not data:
                    if proc.poll() is not None:
                        stderr_msg = ""
                        if proc.stderr:
                            stderr_msg = proc.stderr.read().decode("utf-8", errors="ignore").strip()
                        if stderr_msg:
                            raise RuntimeError(f"Audio stream ended: {stderr_msg.splitlines()[-1]}")
                        break
                    time.sleep(0.05)
                    continue

                buf.extend(data)
                if len(buf) >= CHUNK_BYTES:
                    chunk = bytes(buf[:CHUNK_BYTES])
                    del buf[:CHUNK_BYTES]

                    audio = np.frombuffer(chunk, dtype=np.int16).astype(np.float32) / 32768.0
                    rms = float(np.sqrt(np.mean(audio * audio)))
                    if rms < 0.008:
                        continue  # skip near-silence

                    lang_arg = None
                    if self.source_lang and self.source_lang != "auto":
                        lang_arg = self.source_lang.split("-")[0]

                    segments, info = model.transcribe(
                        audio,
                        language=lang_arg,
                        beam_size=1,
                        vad_filter=True,
                        vad_parameters={"min_silence_duration_ms": 400},
                        condition_on_previous_text=False,
                    )

                    text = " ".join(seg.text.strip() for seg in segments if seg.text.strip()).strip()
                    if not text or len(text) < 2:
                        continue
                    # Avoid repeating identical consecutive lines
                    if text.lower() == self.last_text.lower():
                        continue
                    self.last_text = text

                    detected = getattr(info, "language", None) or self.source_lang
                    translated = translate_free(text, detected, self.target_lang)
                    self.seq += 1
                    elapsed = round(time.time() - self.start_time, 1)

                    self.broadcast(
                        "caption",
                        {
                            "id": self.seq,
                            "original": text,
                            "translated": translated,
                            "lang": detected,
                            "targetLang": self.target_lang,
                            "sec": elapsed,
                        },
                    )

            if not self.stop_event.is_set():
                self.set_status("idle", "Stream ended.")
        except Exception as exc:
            if not self.stop_event.is_set():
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
                model_name = body.get("model", "tiny")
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
