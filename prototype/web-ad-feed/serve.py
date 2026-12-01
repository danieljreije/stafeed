"""Dev server for the prototype. Unlike `python -m http.server`, it tells the browser never to keep
a file, so an edit always shows up on reload. Run from anywhere: python prototype/web-ad-feed/serve.py"""
import functools
import http.server
import pathlib


class Fresh(http.server.SimpleHTTPRequestHandler):
    def end_headers(self):
        self.send_header("Cache-Control", "no-store")
        super().end_headers()


here = str(pathlib.Path(__file__).resolve().parent)
print("Serving http://127.0.0.1:8731", flush=True)
http.server.ThreadingHTTPServer(("127.0.0.1", 8731), functools.partial(Fresh, directory=here)).serve_forever()
