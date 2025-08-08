import os
import io
import tempfile
import logging
from pathlib import Path
from typing import Optional, Tuple
import uuid

from flask import Flask, request, jsonify, Response
from flask_cors import CORS
import json

# Configure Flask app
app = Flask(__name__)
CORS(app)  # Enable CORS for frontend communication

# 2GB upload limit
app.config['MAX_CONTENT_LENGTH'] = 2 * 1024 * 1024 * 1024

# Basic logging
logging.basicConfig(level=logging.INFO)

# Globals for preloaded models
WHISPER_MODEL = None
SENSEVOICE_MODEL = None
INITIALIZED = False

# Language routing sets
ASIAN_LANGS = {"zh", "yue", "ja", "ko", "zh-cn", "zh-tw"}
EU_LANGS = {"en", "es", "fr", "de", "it", "pt", "nl", "sv", "no", "da", "fi", "pl", "cs", "sk", "sl", "ro", "hu", "el", "tr", "uk", "ru"}

ALLOWED_EXTENSIONS = {
    'mp3', 'mp4', 'm4a', 'wav', 'webm', 'opus', 'ogg', 'flac', 'aac', 'mkv', 'mov'
}


def allowed_file(filename: str) -> bool:
    return '.' in filename and filename.rsplit('.', 1)[1].lower() in ALLOWED_EXTENSIONS


def preload_models():
    global WHISPER_MODEL, SENSEVOICE_MODEL
    try:
        import whisper
        model_name = os.environ.get('WHISPER_MODEL', 'small')
        logging.info(f"Preloading Whisper model: {model_name}")
        WHISPER_MODEL = whisper.load_model(model_name)
        logging.info("Whisper loaded")
    except Exception as e:
        logging.warning(f"Failed to preload Whisper: {e}")
        WHISPER_MODEL = None

    try:
        from funasr import AutoModel
        sv_model_id = os.environ.get('SENSEVOICE_MODEL', 'iic/SenseVoiceSmall')
        logging.info(f"Preloading SenseVoice model: {sv_model_id}")
        SENSEVOICE_MODEL = AutoModel(model=sv_model_id)
        logging.info("SenseVoice loaded")
    except Exception as e:
        logging.warning(f"Failed to preload SenseVoice: {e}")
        SENSEVOICE_MODEL = None


@app.before_request
def _ensure_preloaded():
    global INITIALIZED
    if not INITIALIZED and os.environ.get('PRELOAD_MODELS', 'true').lower() != 'false':
        # Preload once on the first request in this worker
        preload_models()
        INITIALIZED = True


@app.errorhandler(413)
def request_entity_too_large(_):
    return jsonify({'success': False, 'error': 'File too large. Max size is 2GB.'}), 413


@app.route('/api/health', methods=['GET'])
def health():
    return jsonify({
        'status': 'ok', 
        'service': 'vidtotext-backend',
        'whisper': WHISPER_MODEL is not None, 
        'sensevoice': SENSEVOICE_MODEL is not None
    })


def detect_language_with_whisper(audio_path: Path) -> Tuple[str, Optional[object]]:
    """Use Whisper to detect language. Returns (lang, model)."""
    global WHISPER_MODEL
    import whisper
    model = WHISPER_MODEL or whisper.load_model(os.environ.get('WHISPER_MODEL', 'small'))
    arr = whisper.load_audio(str(audio_path))
    # Use first 30s for detection
    arr = whisper.pad_or_trim(arr)
    mel = whisper.log_mel_spectrogram(arr)
    _, probs = model.detect_language(mel)
    lang = max(probs, key=probs.get)
    return lang, model


def transcribe_with_whisper(audio_path: Path, model) -> Tuple[str, str, str]:
    import whisper
    arr = whisper.load_audio(str(audio_path))
    result = model.transcribe(arr, language=None)
    text = (result.get('text') or '').strip()
    language = result.get('language') or 'auto'
    return text, language, f"whisper-{os.environ.get('WHISPER_MODEL', 'small')}"


def transcribe_with_sensevoice(audio_path: Path) -> Tuple[str, str, str]:
    # Minimal wrapper using funASR AutoModel
    from funasr import AutoModel
    model = SENSEVOICE_MODEL or AutoModel(model=os.environ.get('SENSEVOICE_MODEL', 'iic/SenseVoiceSmall'))
    res = model.generate(input=str(audio_path))
    # funASR returns a list of dicts; collect text
    if isinstance(res, list):
        text = ' '.join([item.get('text', '') for item in res]).strip()
    else:
        text = str(res)
    # For simplicity, mark language as zh when routing to SenseVoice unless it returns language
    language = 'zh'
    return text, language, os.environ.get('SENSEVOICE_MODEL', 'iic/SenseVoiceSmall')


@app.route('/api/transcribe', methods=['POST'])
def transcribe_route():
    # Generate job ID for tracking
    job_id = str(uuid.uuid4())
    
    # Handle URL transcription
    if request.json and 'url' in request.json:
        return transcribe_url(job_id)
    
    # Handle file upload transcription
    if 'file' not in request.files:
        return jsonify({'success': False, 'error': 'No file part in request'}), 400

    file = request.files['file']
    if file.filename == '':
        return jsonify({'success': False, 'error': 'No file selected'}), 400

    if not allowed_file(file.filename):
        return jsonify({'success': False, 'error': 'Unsupported file type'}), 400

    temp_path: Optional[Path] = None
    try:
        # Save to a temp file; delete after processing
        suffix = Path(file.filename).suffix
        with tempfile.NamedTemporaryFile(delete=False, suffix=suffix) as tmp:
            temp_path = Path(tmp.name)
            file.save(tmp)

        # Size guard
        two_gb = 2 * 1024 * 1024 * 1024
        if temp_path.stat().st_size > two_gb:
            return jsonify({'success': False, 'error': 'File too large. Max size is 2GB.'}), 413

        # Detect language via Whisper
        lang, whisper_model = detect_language_with_whisper(temp_path)
        logging.info(f"Detected language: {lang}")

        # Route: Asian -> SenseVoice; else -> Whisper
        engine = 'sensevoice' if lang.lower() in ASIAN_LANGS else 'whisper'

        if engine == 'sensevoice':
            text, language, model_name = transcribe_with_sensevoice(temp_path)
        else:
            text, language, model_name = transcribe_with_whisper(temp_path, whisper_model)

        return jsonify({
            'success': True,
            'jobId': job_id,
            'engine': engine,
            'model': model_name,
            'language': language,
            'text': text,
            'status': 'completed'
        })

    except Exception as e:
        logging.exception('Transcription error')
        return jsonify({'success': False, 'error': str(e)}), 500

    finally:
        if temp_path and temp_path.exists():
            try:
                temp_path.unlink()
            except Exception as ce:
                logging.warning(f"Failed to delete temp file {temp_path}: {ce}")


def transcribe_url(job_id: str):
    """Handle URL-based transcription"""
    try:
        data = request.get_json()
        url = data.get('url', '').strip()
        
        if not url:
            return jsonify({'success': False, 'error': 'No URL provided'}), 400
        
        # Extract audio using yt-dlp
        import yt_dlp
        
        temp_path = None
        try:
            # Create temp directory
            temp_dir = Path(tempfile.gettempdir()) / 'vidtotext'
            temp_dir.mkdir(exist_ok=True)
            
            # Generate unique filename
            temp_filename = temp_dir / f'audio_{uuid.uuid4().hex}.mp3'
            
            # Configure yt-dlp
            ydl_opts = {
                'format': 'bestaudio/best',
                'outtmpl': str(temp_filename),
                'quiet': True,
                'no_warnings': True,
                'postprocessors': [{
                    'key': 'FFmpegExtractAudio',
                    'preferredcodec': 'mp3',
                    'preferredquality': '192',
                }],
            }
            
            # Download audio
            logging.info(f"Downloading audio from URL: {url}")
            with yt_dlp.YoutubeDL(ydl_opts) as ydl:
                info = ydl.extract_info(url, download=True)
                video_title = info.get('title', 'Unknown')
            
            # Find the actual downloaded file
            temp_path = temp_filename
            if not temp_path.exists():
                # Check for common audio extensions
                for ext in ['.mp3', '.m4a', '.opus', '.webm', '.wav']:
                    check_file = temp_filename.with_suffix(ext)
                    if check_file.exists():
                        temp_path = check_file
                        break
            
            if not temp_path.exists():
                return jsonify({'success': False, 'error': 'Failed to download audio'}), 500
            
            # Detect language via Whisper
            lang, whisper_model = detect_language_with_whisper(temp_path)
            logging.info(f"Detected language: {lang}")
            
            # Route: Asian -> SenseVoice; else -> Whisper
            engine = 'sensevoice' if lang.lower() in ASIAN_LANGS else 'whisper'
            
            if engine == 'sensevoice':
                text, language, model_name = transcribe_with_sensevoice(temp_path)
            else:
                text, language, model_name = transcribe_with_whisper(temp_path, whisper_model)
            
            return jsonify({
                'success': True,
                'jobId': job_id,
                'engine': engine,
                'model': model_name,
                'language': language,
                'text': text,
                'title': video_title,
                'status': 'completed'
            })
            
        finally:
            # Clean up
            if temp_path and temp_path.exists():
                try:
                    temp_path.unlink()
                except Exception as e:
                    logging.warning(f"Failed to delete temp file: {e}")
                    
    except Exception as e:
        logging.exception('URL transcription error')
        return jsonify({'success': False, 'error': str(e)}), 500


@app.route('/api/job/<job_id>', methods=['GET'])
def get_job_status(job_id):
    """Get job status - for future implementation of async processing"""
    # For now, we process synchronously, so this is a placeholder
    return jsonify({
        'jobId': job_id,
        'status': 'completed',
        'progress': 100
    })


if __name__ == '__main__':
    port = int(os.environ.get('PORT', '5000'))
    app.run(host='0.0.0.0', port=port, debug=True)
