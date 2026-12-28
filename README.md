---
title: LinguaLive
emoji: 🎙️
colorFrom: blue
colorTo: indigo
sdk: docker
app_port: 7860
pinned: false
---

# LinguaLive — Free Real-Time YouTube Livestream Translator

Watch any **YouTube livestream or video** with **free, real-time translated subtitles** — no paid API keys required.

## Features

- **Auto-Translate YouTube Livestreams**: Paste any YouTube URL (`youtube.com/live/...`, `watch?v=...`, `youtu.be/...`, or video ID) and click **Load Stream**.
- **Free Local Speech-to-Text**: Uses [`yt-dlp`](https://github.com/yt-dlp/yt-dlp), bundled `ffmpeg` (`imageio-ffmpeg`), and [`faster-whisper`](https://github.com/SYSTRAN/faster-whisper) (`tiny` model by default) to transcribe live stream audio on your machine.
- **Live Bilingual Subtitle Overlay**: Floating CC bar directly over the video player with font sizes (`S`/`M`/`L`), bilingual toggle, CC toggle, and optional TTS auto-speak.
- **Live Transcript Sidebar**: Timestamped scrolling feed with per-line Listen/Copy, **Import CC** (`.srt`/`.vtt`/`.txt`), and **Export `.srt` / `.txt`**.
- **30+ Languages + Auto-Detect**: Includes RTL layout support (Arabic, Hebrew, Persian, Urdu) and live language switching without restarting the stream.
- **Also includes**: Standalone **Text & Voice** translator, two-way **Conversation** mode, **History & Favorites**, and Dark/Light themes.

## Quick Start (Free, No API Keys)

### Requirements
- Python 3.10+

### Install & Run

```bash
git clone https://github.com/HaiPhan285/translate.git
cd translate

python3 -m venv .venv
source .venv/bin/activate   # On Windows: .venv\Scripts\activate
pip install -r requirements.txt

python server.py
```

Then open **http://127.0.0.1:8000** in your browser!

1. Select your **Source** language (or **Auto-detect**) and **Target** language.
2. Paste a YouTube livestream or video URL and click **Load Stream**.
3. On the first run, Whisper downloads the free `tiny` model (~75 MB) once — after that, live translated subtitles stream automatically over the video.

## Deploy Online (Share a Public Link)

### Full Backend (Auto-Translate YouTube Streams)
- **Hugging Face Spaces (Free, Docker)**: Create a new Space → select **Docker** → connect this repo (already listens on port `7860` with `Dockerfile`).
- **Render (Free tier, Docker)**: Create a new **Web Service** → connect this repo (auto-detects `render.yaml` & `Dockerfile`).

> Note: Cloud datacenter IPs are occasionally rate-limited or blocked by YouTube (`yt-dlp`). Running `python server.py` locally is the most reliable free option.

### Static Only (GitHub Pages)
Push to `main` and enable **Settings → Pages → Source: GitHub Actions**. The included workflow (`.github/workflows/pages.yml`) automatically publishes the browser-only frontend.

## Optional: Static / Browser-Only Mode

You can also open or host the frontend (`index.html`, `styles.css`, `app.js`) on GitHub Pages without Python. In browser-only mode, you can use **Mic Listen** (Web Speech API), **Tab Audio** (with a Whisper-compatible endpoint in Settings), **Import CC**, **Text & Voice**, and **Conversation** modes.

> **Note:** Automatic YouTube livestream audio extraction requires running `server.py` locally (because browsers block direct audio reading from cross-origin YouTube iframes).

## License

MIT
