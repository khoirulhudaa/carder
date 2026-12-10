import { Router } from 'express';
import mongoose from 'mongoose';

const router = Router();
const DB_STATE = ['terputus', 'terhubung', 'menghubungkan', 'memutuskan'];

// GET /api/test : cek server dan database
router.get('/', (req, res) => {
  res.json({
    ok: true,
    pesan: 'Server jalan',
    database: DB_STATE[mongoose.connection.readyState] || 'tidak diketahui',
    waktu: new Date().toISOString(),
  });
});

// POST /api/test/echo : cek body JSON terbaca
router.post('/echo', (req, res) => {
  res.json({ ok: true, diterima: req.body ?? null });
});

export default router;