import http.server, json, os, functools

ROOT = os.path.dirname(os.path.abspath(__file__))

class H(http.server.SimpleHTTPRequestHandler):
    def do_POST(self):
        # reachable through ngrok, so cap the size and accept only a JSON list
        try:
            n = int(self.headers.get('Content-Length', 0))
            if self.path != '/log' or not 0 < n <= 200_000:
                raise ValueError
            rows = json.loads(self.rfile.read(n))
            if not isinstance(rows, list):
                raise ValueError
        except ValueError:
            return self.send_error(400)
        with open(os.path.join(ROOT, 'answers.jsonl'), 'a') as f:
            f.writelines(json.dumps(r) + '\n' for r in rows)
        self.send_response(204)
        self.end_headers()

port = int(os.environ.get('PORT', 8000))
http.server.ThreadingHTTPServer(('127.0.0.1', port), functools.partial(H, directory=ROOT)).serve_forever()
