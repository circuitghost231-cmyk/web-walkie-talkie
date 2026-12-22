const express = require('express');
const http = require('http');
const { Server } = require('socket.io');

const app = express();
const server = http.createServer(app);
const io = new Server(server);

app.use(express.static('public'));

const users = {}; // { socketId: "Name" }

io.on('connection', (socket) => {
  socket.on('register', (name) => {
    const cleanName = (name || 'Device').trim().slice(0, 24);
    users[socket.id] = cleanName;
    io.emit('user-list', users);
  });

  // Update name live without disconnecting
  socket.on('rename', (newName) => {
    const cleanName = (newName || '').trim().slice(0, 24);
    if (!cleanName) return;
    users[socket.id] = cleanName;
    io.emit('user-list', users);
  });

  // Immediately remove user from everyone's online list
  socket.on('unregister', () => {
    delete users[socket.id];
    io.emit('user-list', users);
  });

  // WebRTC live voice signaling (1-to-1 only, nothing recorded or saved)
  socket.on('signal', ({ to, data }) => {
    if (users[to]) {
      io.to(to).emit('signal', { from: socket.id, fromName: users[socket.id], data });
    }
  });

  socket.on('ptt-status', ({ to, isTalking }) => {
    if (users[to]) {
      io.to(to).emit('peer-talking', { from: socket.id, fromName: users[socket.id], isTalking });
    }
  });

  socket.on('disconnect', () => {
    delete users[socket.id];
    io.emit('user-list', users);
  });
});

const PORT = process.env.PORT || 3000;
server.listen(PORT, '0.0.0.0', () => {
  console.log(`Live Walkie-Talkie server running on port ${PORT}`);
});
