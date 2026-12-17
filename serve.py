#!/usr/bin/env python3
"""Sobe o Ferreira OS local com os headers que o Linux na aba exige.
Uso: python3 serve.py  ->  http://localhost:8321"""
import http.server, functools, pathlib

class Handler(http.server.SimpleHTTPRequestHandler):
    def end_headers(self):
        self.send_header('Cross-Origin-Embedder-Policy', 'require-corp')
        self.send_header('Cross-Origin-Opener-Policy', 'same-origin')
        self.send_header('Cross-Origin-Resource-Policy', 'cross-origin')
        super().end_headers()
    def log_message(self, *args):
        pass

if __name__ == '__main__':
    root = pathlib.Path(__file__).parent
    handler = functools.partial(Handler, directory=str(root))
    print('Ferreira OS em http://localhost:8321  (Ctrl+C pra desligar)')
    http.server.ThreadingHTTPServer(('127.0.0.1', 8321), handler).serve_forever()
