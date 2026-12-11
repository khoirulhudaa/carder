// src/lib/socket.js
import { io } from 'socket.io-client';

let socket = null;

// satu koneksi untuk seluruh aplikasi; cookie login ikut terkirim otomatis
export function getSocket() {
  if (!socket) socket = io({ withCredentials: true, autoConnect: false });
  if (!socket.connected && !socket.active) socket.connect();
  return socket;
}

// panggil saat logout
export function closeSocket() {
  socket?.disconnect();
  socket = null;
}

// emit dengan balasan (ack) + batas waktu
export const emitAck = (event, data) => new Promise((resolve) => {
  getSocket().timeout(10_000).emit(event, data, (err, res) => {
    resolve(err ? { ok: false, error: 'Server tidak merespons' } : res);
  });
});