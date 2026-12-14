// server/duelView.js
// Mengubah state engine (milik server) menjadi state yang aman dikirim ke SATU pemain:
//  1) sudut pandang dibalik, supaya pemain itu selalu menjadi 'player' di kliennya
//  2) info rahasia disamarkan: tangan & deck lawan, urutan deck sendiri, jebakan lawan,
//     Boon lawan yang disembunyikan, isi tawaran Boon milik lawan, kantong energi,
//     serta snapshot mesin waktu (berisi tangan & urutan deck kedua pemain).

export const flipSide = (v) => (v === 'player' ? 'enemy' : v === 'enemy' ? 'player' : v);
const swap = (o) => (o ? { player: o.enemy, enemy: o.player } : o);

function flipEvent(e) {
  const n = { ...e };
  if (n.side) n.side = flipSide(n.side);
  if (n.scorer) n.scorer = flipSide(n.scorer);
  return n;
}

function flip(s) {
  return {
    ...s,
    players: swap(s.players),
    names: swap(s.names),
    avatars: swap(s.avatars),
    active: flipSide(s.active),
    winner: flipSide(s.winner),
    promote: flipSide(s.promote),
    first: flipSide(s.first),
    boonQueue: (s.boonQueue || []).map(flipSide),
    boonOffer: s.boonOffer && { ...s.boonOffer, side: flipSide(s.boonOffer.side) },
    log: (s.log || []).map((l) => ({ ...l, side: flipSide(l.side) })),
    fx: (s.fx || []).map(flipEvent),
  };
}

// kartu tersamar: uid palsu supaya urutan deck asli tidak bisa ditebak dari uid
const blank = (_, i) => ({ uid: -(i + 1), id: null });

function redact(v) {
  const me = v.players.player;
  const foe = v.players.enemy;
  const peekHand = me.peekHand === v.turn;
  const peekN = me.peekDeck?.turn === v.turn ? me.peekDeck.n : 0;

  const players = {
    player: { ...me, deck: me.deck.map(blank), energyBag: [] },
    enemy: {
      ...foe,
      hand: peekHand ? foe.hand : foe.hand.map(blank),
      // kartu teratas = ujung array (engine menarik dengan pop)
      deck: foe.deck.map((c, i) => (i >= foe.deck.length - peekN ? c : blank(c, i))),
      traps: foe.traps.map((t) => t && { uid: t.uid, id: null }),
      picks: foe.hideBoon ? (foe.picks || []).map(() => 'hidden') : foe.picks,
      energyBag: [],
    },
  };

  const boonOffer = v.boonOffer && v.boonOffer.side !== 'player'
    ? { ...v.boonOffer, options: [] }
    : v.boonOffer;

  const fx = (v.fx || []).map((e) => (e.type === 'cast' && e.hidden && e.side === 'enemy' ? { ...e, id: null } : e));

  // klien hanya perlu tahu giliran mana yang tersimpan (untuk mengecek kartu waktu
  // bisa dimainkan); isi snapshot tidak boleh ikut terkirim
  const history = (v.history || []).map((h) => ({ turn: h.turn }));
  const { spent, ...safe } = v;

  return { ...safe, players, boonOffer, fx, history };
}

export function viewFor(state, seat) {
  return redact(seat === 'player' ? state : flip(state));
}