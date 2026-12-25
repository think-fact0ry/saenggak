import http.server,threading,functools
L=threading.Lock()
class H(http.server.SimpleHTTPRequestHandler):
    def do_POST(s):
        b=s.rfile.read(int(s.headers.get('content-length',0)))
        with L: open('/tmp/page.log','ab').write(b+b'\n')
        s.send_response(204);s.end_headers()
    def end_headers(s): s.send_header('cache-control','no-store');super().end_headers()
    def log_message(s,*a): pass
h=functools.partial(H,directory='web')
for p in(8000,8001): threading.Thread(target=http.server.ThreadingHTTPServer(('',p),h).serve_forever).start()
