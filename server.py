import http.server,threading,functools,time,subprocess,signal,os
L=threading.Lock();V=[None]
def w(b):
    with L: open('/tmp/page.log','ab').write(b+b'\n')
class H(http.server.SimpleHTTPRequestHandler):
    def do_POST(s):
        b=s.rfile.read(int(s.headers.get('content-length',0)));w(b)
        s.send_response(204);s.end_headers()
    def do_GET(s):
        w(('%.1f server GET %d %s'%(time.time()*1000,s.server.server_port,s.path)).encode())
        if 'video=1' in s.path and s.server.server_port==8000 and not V[0]:
            V[0]=subprocess.Popen(['xcrun','simctl','io',os.environ.get('SIM','booted'),'recordVideo','--codec','h264','--force','/tmp/v.mov'])
            w(('%.1f server VIDEO start'%(time.time()*1000)).encode())
        if 'video=0' in s.path and V[0]:
            V[0].send_signal(signal.SIGINT);w(b'0 server VIDEO stop')
        super().do_GET()
    def end_headers(s): s.send_header('cache-control','no-store');super().end_headers()
    def log_message(s,*a): pass
h=functools.partial(H,directory=__import__('os').environ.get('WEB','web2'))
for p in(8000,8001): threading.Thread(target=http.server.ThreadingHTTPServer(('',p),h).serve_forever).start()
