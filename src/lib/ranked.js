// src/lib/ranked.js
// Penghubung ke /api/leaderboard. Semua fungsi pencatatan bersifat "best effort":
// kalau server tidak terjangkau, duel tetap berjalan normal dan hasilnya tidak masuk peringkat.

async function call(path, options = {}) {
  const res = await fetch(`/api/leaderboard${path}`, {
    credentials: 'include',
    headers: { 'Content-Type': 'application/json' },
    ...options,
  });
  const type = res.headers.get('content-type') || '';
  // HTML (mis. index.html dari Vite karena proxy /api belum benar) bukan jawaban API
  if (!type.includes('application/json')) {
    throw new Error('Server peringkat tidak terjangkau. Pastikan server API berjalan.');
  }
  const data = await res.json().catch(() => null);
  if (!res.ok) throw new Error(data?.error || 'Permintaan gagal');
  if (!data || typeof data !== 'object') throw new Error('Respons server tidak valid');
  return data;
}

// papan peringkat: scope 'season' | 'all' (hanya memengaruhi daftar kartu)
export async function fetchLeaderboard(scope = 'season') {
  const d = await call(`?scope=${scope === 'all' ? 'all' : 'season'}`);
  if (!d.rules || !d.season || !Array.isArray(d.players) || !Array.isArray(d.cards)) {
    throw new Error('Respons papan peringkat tidak lengkap. Restart server API lalu coba lagi.');
  }
  return d;
}

// dipanggil saat duel vs komputer dimulai; mengembalikan Promise<tiket | null>
export function startRankedTicket(difficulty, deck) {
  return call('/start', { method: 'POST', body: JSON.stringify({ difficulty, deck }) })
    .then((d) => d.ticket)
    .catch(() => null);
}

// dipanggil saat duel selesai; ticketPromise = hasil startRankedTicket
export function finishRankedTicket(ticketPromise, won) {
  return Promise.resolve(ticketPromise)
    .then((ticket) => (ticket ? call('/finish', { method: 'POST', body: JSON.stringify({ ticket, won }) }) : null))
    .catch(() => null);
}