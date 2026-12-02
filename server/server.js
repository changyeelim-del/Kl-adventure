const crypto = require('crypto');
const http = require('http');
const fs = require('fs');
const path = require('path');
const { WebSocketServer } = require('ws');

const port = Number(process.env.PORT || 3000);
const publicDir = path.join(__dirname, 'public');

const server = http.createServer((req, res) => {
  const requestPath = req.url === '/' ? '/index.html' : req.url.split('?')[0];
  const filePath = path.normalize(path.join(publicDir, requestPath));

  if (!filePath.startsWith(publicDir)) {
    res.writeHead(403);
    return res.end('Forbidden');
  }

  fs.readFile(filePath, (error, data) => {
    if (error) {
      res.writeHead(error.code === 'ENOENT' ? 404 : 500);
      return res.end(error.code === 'ENOENT' ? 'Not found' : 'Server error');
    }

    const ext = path.extname(filePath);
    res.setHeader('Content-Type', {
      '.html': 'text/html; charset=utf-8',
      '.css': 'text/css; charset=utf-8',
      '.js': 'text/javascript; charset=utf-8'
    }[ext] || 'application/octet-stream');
    res.end(data);
  });
});

const wss = new WebSocketServer({ server });
const rooms = new Map();

function getRoom(code) {
  if (!rooms.has(code)) rooms.set(code, new Map());
  return rooms.get(code);
}

wss.on('connection', (socket) => {
  let roomCode = null;
  let clientId = null;

  socket.on('message', (raw) => {
    let message;
    try {
      message = JSON.parse(raw.toString());
    } catch {
      return;
    }

    if (message.type === 'join') {
      roomCode = String(message.room || '').replace(/[^A-Z0-9]/g, '').slice(0, 12);
      clientId = crypto.randomUUID();

      if (!roomCode) return;
      const room = getRoom(roomCode);
      if (room.size >= 2) {
        socket.send(JSON.stringify({ type: 'room-full' }));
        return;
      }

      room.set(clientId, socket);
      socket.send(JSON.stringify({ type: 'joined', clientId }));

      for (const [id, peer] of room) {
        if (id !== clientId) peer.send(JSON.stringify({ type: 'peer-joined', peerId: clientId }));
      }
      return;
    }

    if (!roomCode || !clientId) return;
    const room = rooms.get(roomCode);
    if (!room) return;

    if (message.type === 'signal' && typeof message.target === 'string') {
      const peer = room.get(message.target);
      if (peer) peer.send(JSON.stringify({
        type: 'signal',
        sender: clientId,
        data: message.data
      }));
    }
  });

  socket.on('close', () => {
    if (!roomCode || !clientId) return;
    const room = rooms.get(roomCode);
    if (!room) return;
    room.delete(clientId);

    for (const peer of room.values()) {
      peer.send(JSON.stringify({ type: 'peer-left', peerId: clientId }));
    }
    if (room.size === 0) rooms.delete(roomCode);
  });
});

server.listen(port, '0.0.0.0', () => {
  console.log(`KL Remote Desktop running on http://localhost:${port}`);
});
