import { OAuth2Client } from 'google-auth-library';
import mongoose from 'mongoose';
import { createApp } from './app.js';
import User from './User.js';

const { MONGODB_URI, JWT_SECRET, GOOGLE_CLIENT_ID, PORT = 4000, NODE_ENV } = process.env;

if (!MONGODB_URI || !JWT_SECRET) {
  console.error('MONGODB_URI dan JWT_SECRET wajib diisi di server/.env');
  process.exit(1);
}

const google = new OAuth2Client(GOOGLE_CLIENT_ID);

async function verifyGoogle(idToken) {
  if (!GOOGLE_CLIENT_ID) throw new Error('GOOGLE_CLIENT_ID belum diisi');
  const ticket = await google.verifyIdToken({ idToken, audience: GOOGLE_CLIENT_ID });
  return ticket.getPayload();
}

await mongoose.connect(MONGODB_URI);
console.log('MongoDB terhubung');

createApp({ User, jwtSecret: JWT_SECRET, verifyGoogle, isProd: NODE_ENV === 'production' })
  .listen(PORT, () => console.log(`Server jalan di http://localhost:${PORT}`));