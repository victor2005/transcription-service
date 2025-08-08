# VidtoText

A modern AI-powered video and audio transcription service with intelligent language detection and routing. Transform YouTube videos, URLs, or local files into accurate text transcripts.

## Features

### Frontend
- Upload audio/video files (MP3, WAV, M4A, MP4, MOV, and more)
- Paste YouTube URLs or direct media links
- Clean, modern UI with real-time progress
- Copy and download transcripts
- Responsive design with dark theme

### Backend
- **Intelligent Language Routing**:
  - Asian languages (Chinese, Japanese, Korean) → SenseVoice
  - English/European languages → Whisper
- Automatic language detection
- Support for 2GB file uploads
- YouTube and direct URL support via yt-dlp
- Ephemeral processing (no data stored)

## Tech Stack

### Frontend
- React + TypeScript
- Tailwind CSS + Shadcn/ui
- Vite
- React Query

### Backend
- Flask + Flask-CORS
- OpenAI Whisper
- FunASR SenseVoice
- yt-dlp
- FFmpeg

## Getting Started

### Prerequisites
- Node.js 18+
- Python 3.10+
- FFmpeg installed
- 8GB+ RAM recommended

### Development Setup

1. **Clone the repository**
   ```bash
   git clone https://github.com/victor2005/whisperwave-transcribe.git
   cd whisperwave-transcribe
   ```

2. **Backend Setup**
   ```bash
   cd backend
   python -m venv venv
   source venv/bin/activate  # On Windows: venv\Scripts\activate
   pip install -r requirements.txt
   python app.py
   ```
   Backend runs on http://localhost:5000

3. **Frontend Setup** (in a new terminal)
   ```bash
   npm install  # or bun install
   npm run dev  # or bun run dev
   ```
   Frontend runs on http://localhost:5173

### Production Build

**Frontend:**
```bash
npm run build
# Files will be in dist/
```

**Backend:**
```bash
cd backend
gunicorn --worker-class gevent --workers 1 --bind 0.0.0.0:5000 app:app
```

## Deployment

### Docker Deployment

1. **Backend:**
   ```bash
   cd backend
   docker build -t vidtotext-backend .
   docker run -p 5000:5000 vidtotext-backend
   ```

2. **Frontend:**
   - Build the frontend: `npm run build`
   - Serve the `dist` folder with any static file server (nginx, Vercel, Netlify)

### Environment Variables

**Backend:**
```bash
WHISPER_MODEL=small       # Options: tiny, base, small, medium, large
SENSEVOICE_MODEL=iic/SenseVoiceSmall
PRELOAD_MODELS=true
PORT=5000
```

**Frontend:**
```bash
VITE_API_URL=http://localhost:5000  # Backend API URL
```

## API Documentation

### POST /api/transcribe

**File Upload:**
```bash
curl -X POST http://localhost:5000/api/transcribe \
  -F "file=@audio.mp3"
```

**URL Transcription:**
```bash
curl -X POST http://localhost:5000/api/transcribe \
  -H "Content-Type: application/json" \
  -d '{"url": "https://www.youtube.com/watch?v=VIDEO_ID"}'
```

**Response:**
```json
{
  "success": true,
  "jobId": "abc123",
  "text": "Transcribed text here...",
  "language": "en",
  "engine": "whisper",
  "model": "whisper-small",
  "title": "Video Title (for URLs)",
  "status": "completed"
}
```

## Performance

- First request: 30-60s (model loading)
- Subsequent requests: ~2-10s per minute of audio
- Memory: 2-4GB depending on model size

## License

MIT
