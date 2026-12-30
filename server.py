import http.server,functools,time,json
P={}
def w(b): open('/tmp/page.log','ab').write(b+b'\n')
class H(http.server.SimpleHTTPRequestHandler):
    real=http.server.SimpleHTTPRequestHandler
    def do_POST(s):
        b=s.rfile.read(int(s.headers.get('content-length',0)));w(b)
        try: o=json.loads(b);P[o['g']]=o
        except Exception: pass
        s.send_response(204);s.end_headers()
    def do_GET(s):
        if s.path.startswith('/mark'): w(('MARK '+s.path[8:]).encode());s.send_response(204);s.end_headers();return
        if s.path.startswith('/pos'):
            b=json.dumps(P.get(s.path[7:],{})).encode();s.send_response(200);s.end_headers();s.wfile.write(b);return
        super().do_GET()
    def end_headers(s): s.send_header('cache-control','no-store');super().end_headers()
    def log_message(s,*a): pass
http.server.ThreadingHTTPServer(('',8000),functools.partial(H,directory='web')).serve_forever()
