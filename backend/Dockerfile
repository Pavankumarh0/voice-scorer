FROM python:3.11-slim

# ffmpeg provides both `ffmpeg` and `ffprobe`.
# libasound2 is needed by the Azure Speech SDK at runtime.
RUN apt-get update \
    && apt-get install -y --no-install-recommends ffmpeg libasound2 ca-certificates \
    && rm -rf /var/lib/apt/lists/*

WORKDIR /app

COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

COPY app ./app

ENV PORT=8000
EXPOSE 8000

CMD ["sh", "-c", "uvicorn app.main:app --host 0.0.0.0 --port ${PORT}"]
