#!/usr/bin/env python3
"""Serve only the extracted preview's site folder, on the local device."""
import functools, http.server, pathlib, threading, webbrowser
site=pathlib.Path(__file__).resolve().parent/'site'
if not site.joinpath('index.html').is_file():
 raise SystemExit('请完整解压 ZIP 后再运行。')
class Handler(http.server.SimpleHTTPRequestHandler):
 def list_directory(self,path):
  self.send_error(404)
 def log_message(self,*args):pass
factory=functools.partial(Handler,directory=str(site))
with http.server.ThreadingHTTPServer(("127.0.0.1",0),factory) as server:
 url=f'http://127.0.0.1:{server.server_port}/'
 print('重返善高 · 本机离线预览:',url,flush=True)
 print('如果没有自动弹出浏览器，复制上面的地址。结束后按 Ctrl+C。',flush=True)
 threading.Timer(.35,webbrowser.open,args=(url,)).start()
 try:server.serve_forever()
 except KeyboardInterrupt:pass
