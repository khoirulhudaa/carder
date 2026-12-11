import mongoose from 'mongoose';

// satu dokumen = "from mengikuti to". Mutual = ada dua arah.
const followSchema = new mongoose.Schema(
  {
    from: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    to: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  },
  { timestamps: true },
);

followSchema.index({ from: 1, to: 1 }, { unique: true });
followSchema.index({ to: 1 });

export default mongoose.model('Follow', followSchema);