"""Stand-ins for Cloudinary and an SMTP provider, listening on this machine only."""

import json
import socketserver
import threading
from contextlib import contextmanager
from http.server import BaseHTTPRequestHandler, HTTPServer


@contextmanager
def _running(server):
    thread = threading.Thread(target=server.serve_forever, args=(0.05,), daemon=True)
    thread.start()
    try:
        yield server
    finally:
        server.shutdown()
        server.server_close()
        thread.join()


class _CloudinaryHandler(BaseHTTPRequestHandler):
    def do_POST(self):  # noqa: N802
        body = self.rfile.read(int(self.headers["Content-Length"]))
        self.server.uploads.append((self.path, body))
        if self.server.fail:
            status, reply = 401, {"error": {"message": "Invalid Signature"}}
        else:
            url = "https://res.cloudinary.com/demo/image/upload/v1/photo.png"
            status, reply = 200, {"secure_url": url, "public_id": "photo"}
        data = json.dumps(reply).encode()
        self.send_response(status)
        self.send_header("Content-Length", str(len(data)))
        self.end_headers()
        self.wfile.write(data)

    def log_message(self, *args):
        pass


def fake_cloudinary():
    server = HTTPServer(("127.0.0.1", 0), _CloudinaryHandler)
    server.uploads = []
    server.fail = False
    return _running(server)


class _SmtpHandler(socketserver.StreamRequestHandler):
    def _reply(self, line):
        self.wfile.write(line.encode() + b"\r\n")

    def handle(self):
        self._reply("220 fake")
        recipients = []
        while line := self.rfile.readline().decode().strip():
            command = line.split()[0].upper()
            if command == "EHLO":
                self._reply("250-fake")
                self._reply("250 AUTH PLAIN")
            elif command == "AUTH":
                self._reply("535 bad login" if self.server.fail else "235 ok")
            elif command == "RCPT":
                recipients.append(line.split("<")[1].split(">")[0])
                self._reply("250 ok")
            elif command == "DATA":
                self._reply("354 go")
                message = b""
                while (part := self.rfile.readline()) != b".\r\n":
                    message += part
                self.server.messages.append((recipients, message))
                self._reply("250 ok")
            elif command == "QUIT":
                self._reply("221 bye")
                return
            else:
                self._reply("250 ok")


def fake_smtp():
    server = socketserver.TCPServer(("127.0.0.1", 0), _SmtpHandler)
    server.messages = []
    server.fail = False
    return _running(server)
