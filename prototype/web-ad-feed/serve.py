"""Dev server for the prototype: serves site/ the way Cloudflare Pages will.

- Sends the headers from site/_headers (the "/*" block and exact-path blocks), and never serves _headers itself.
- Tells the browser not to keep files, so an edit always shows up on reload.

Run from anywhere: python prototype/web-ad-feed/serve.py [port]
"""
import functools
import http.server
import pathlib
import sys

here = pathlib.Path(__file__).resolve().parent / "site"


def read_rules():
    rules, path = {}, None
    for line in (here / "_headers").read_text(encoding="utf-8").splitlines():
        if not line.strip() or line.lstrip().startswith("#"):
            continue
        if not line[0].isspace():
            path = line.strip()
            rules[path] = []
        elif path:
            name, _, value = line.strip().partition(":")
            rules[path].append((name.strip(), value.strip()))
    return rules


class Site(http.server.SimpleHTTPRequestHandler):
    def send_head(self):
        if self.path.split("?")[0].endswith("/_headers"):
            self.send_error(404)
            return None
        return super().send_head()

    def end_headers(self):
        rules = read_rules()  # read each time, so edits apply without a restart
        path = self.path.split("?")[0]
        sent = rules.get("/*", []) + rules.get(path, [])
        for name, value in sent:
            self.send_header(name, value)
        if not any(name.lower() == "cache-control" for name, _ in sent):
            self.send_header("Cache-Control", "no-store")
        super().end_headers()


port = int(sys.argv[1]) if len(sys.argv) > 1 else 8731
print(f"Serving http://127.0.0.1:{port}", flush=True)
http.server.ThreadingHTTPServer(("127.0.0.1", port), functools.partial(Site, directory=str(here))).serve_forever()
