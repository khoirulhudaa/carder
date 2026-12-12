import mongoose from 'mongoose';

const userSchema = new mongoose.Schema(
  {
    username: { type: String, required: true, unique: true, lowercase: true, trim: true },
    name: { type: String, required: true, trim: true },
    passwordHash: { type: String, select: false }, // kosong untuk akun Google
    googleId: { type: String, unique: true, sparse: true },
    email: String,
    avatar: String,
    progress: { type: mongoose.Schema.Types.Mixed, select: false },
    progressRev: { type: Number, default: 0 },
    // waktu terakhir klaim Pack Gratis; disimpan di server supaya jatah 6 jam tidak bisa dicurangi
    freePackAt: { type: Date, default: null },
  },
  { timestamps: true, minimize: false }, // minimize: false agar objek kosong tetap tersimpan
);

export default mongoose.model('User', userSchema);