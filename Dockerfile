FROM python:3.11-slim

WORKDIR /app

# Install Python dependencies (includes bundled ffmpeg via imageio-ffmpeg)
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

# Copy app files
COPY index.html styles.css app.js server.py README.md ./

# Pre-create writable cache dir for Whisper model downloads (HF Spaces compatible)
RUN mkdir -p /app/.cache && chmod -R 777 /app/.cache
ENV HF_HOME=/app/.cache
ENV HOST=0.0.0.0
ENV PORT=7860

EXPOSE 7860

CMD ["python", "server.py"]
