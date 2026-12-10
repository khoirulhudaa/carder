import mongoose from 'mongoose';

const userSchema = new mongoose.Schema(
  {
    username: { type: String, required: true, unique: true, lowercase: true, trim: true },
    name: { type: String, required: true, trim: true },
    passwordHash: { type: String, select: false }, // kosong untuk akun Google
    googleId: { type: String, unique: true, sparse: true },
    email: String,
    avatar: String,
  },
  { timestamps: true },
);

export default mongoose.model('User', userSchema);