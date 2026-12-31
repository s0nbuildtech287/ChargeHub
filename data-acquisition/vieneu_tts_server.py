"""Lightweight local VieNeu-TTS HTTP server (default voice: Hải Đăng) on 127.0.0.1:8091."""
import io
import os
import tempfile
import urllib.parse
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

os.environ.setdefault("HF_HUB_DISABLE_SYMLINKS_WARNING", "1")

_TTS = None


def get_tts():
    global _TTS
    if _TTS is None:
        from vieneu import Vieneu
        _TTS = Vieneu(mode="v3turbo", precision="int8")
    return _TTS


class TtsHandler(BaseHTTPRequestHandler):
    def do_GET(self):
        parsed = urllib.parse.urlparse(self.path)
        if parsed.path == "/health":
            self.send_response(200)
            self.end_headers()
            self.wfile.write(b"OK")
            return

        if parsed.path != "/tts":
            self.send_response(404)
            self.end_headers()
            return

        qs = urllib.parse.parse_qs(parsed.query)
        text = (qs.get("text", [""])[0] or "").strip()
        voice = (qs.get("voice", ["Hải Đăng"])[0] or "Hải Đăng").strip()
        if not text:
            self.send_response(400)
            self.end_headers()
            return

        tmp_wav = tempfile.NamedTemporaryFile(suffix=".wav", delete=False)
        tmp_wav.close()
        try:
            tts = get_tts()
            audio = tts.infer(text, voice=voice)
            tts.save(audio, tmp_wav.name)
            with open(tmp_wav.name, "rb") as f:
                wav_bytes = f.read()
            self.send_response(200)
            self.send_header("Content-Type", "audio/wav")
            self.send_header("Content-Length", str(len(wav_bytes)))
            self.end_headers()
            self.wfile.write(wav_bytes)
        except Exception as exc:
            msg = str(exc).encode("utf-8", "ignore")
            self.send_response(500)
            self.send_header("Content-Type", "text/plain; charset=utf-8")
            self.end_headers()
            self.wfile.write(msg)
        finally:
            try:
                os.unlink(tmp_wav.name)
            except Exception:
                pass

    def log_message(self, format, *args):
        pass


if __name__ == "__main__":
    print("Preloading VieNeu-TTS (v3turbo, voice: Hải Đăng)...", flush=True)
    get_tts()
    server = ThreadingHTTPServer(("127.0.0.1", 8091), TtsHandler)
    print("VieNeu-TTS server listening on http://127.0.0.1:8091", flush=True)
    server.serve_forever()
