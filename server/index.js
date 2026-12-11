// server/index.js
import http from 'node:http';
import { OAuth2Client } from 'google-auth-library';
import mongoose from 'mongoose';
import { createApp } from './app.js';
import { attachDuelServer } from './duelServer.js';
import User from './User.js';

const { MONGODB_URI, JWT_SECRET, VITE_GOOGLE_CLIENT_ID, PORT = 4000, NODE_ENV } = process.env;

if (!MONGODB_URI || !JWT_SECRET) {
  console.error('MONGODB_URI dan JWT_SECRET wajib diisi di server/.env');
  process.exit(1);
}

const google = new OAuth2Client(VITE_GOOGLE_CLIENT_ID);

async function verifyGoogle(idToken) {
  if (!VITE_GOOGLE_CLIENT_ID) throw new Error('VITE_GOOGLE_CLIENT_ID belum diisi');
  const ticket = await google.verifyIdToken({ idToken, audience: VITE_GOOGLE_CLIENT_ID });
  return ticket.getPayload();
}

await mongoose.connect(MONGODB_URI);
console.log('MongoDB terhubung');

const app = createApp({ User, jwtSecret: JWT_SECRET, verifyGoogle, isProd: NODE_ENV === 'production' });
const server = http.createServer(app);
attachDuelServer(server, { User, jwtSecret: JWT_SECRET });

server.listen(PORT, () => console.log(`Server jalan di http://localhost:${PORT}`));