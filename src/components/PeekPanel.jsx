// Panel intip kartu lawan (Seer Mirelle & Pathfinder Orin). Hilang sendiri saat giliran berganti.
import { Eye, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import Card from './Card.jsx';

function Row({ title, cards, labels, empty }) {
  return (
    <div className="mb-3">
      <p className="mb-1 text-xs font-extrabold text-yellow-200">{title}</p>
      {cards.length === 0 && <p className="py-4 text-center text-sm text-white/70">{empty}</p>}
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-5">
        {cards.map((c, i) => (
          <div key={c.uid} className="flex flex-col items-center gap-1">
            <Card id={c.id} size="md" />
            {labels && <span className="text-[10px] font-bold text-white/80">{labels(i)}</span>}
          </div>
        ))}
      </div>
    </div>
  );
}

export default function PeekPanel({ g }) {
  const me = g.players.player;
  const foe = g.players.enemy;
  const live = !g.winner && g.active === 'player';
  const hand = live && me.peekHand === g.turn;
  const deck = live && me.peekDeck?.turn === g.turn ? me.peekDeck.n : 0;
  const [open, setOpen] = useState(false);

  // terbuka otomatis setiap kali kartu intip baru dimainkan
  const key = `${hand ? g.turn : ''}|${deck ? g.turn : ''}`;
  useEffect(() => { setOpen(key !== '|'); }, [key]);

  // pemberitahuan saat lawan yang mengintip
  const spied = [
    foe.peekHand === g.turn && 'your hand',
    foe.peekDeck?.turn === g.turn && 'the top of your deck',
  ].filter(Boolean);
  if (!g.winner && g.active === 'enemy' && spied.length) {
    return (
      <div className="pointer-events-none fixed inset-x-0 top-16 z-[50] flex justify-center px-4">
        <div className="panel flex items-center gap-2 !rounded-full px-4 py-2 text-sm font-bold">
          <Eye size={16} className="animate-pulse text-yellow-300" /> {g.names.enemy} is looking at {spied.join(' and ')}
        </div>
      </div>
    );
  }

  if (!hand && !deck) return null;
  if (!open) {
    return (
      <button className="btn btn-sm fixed left-2 top-1/2 z-[50]" onClick={() => setOpen(true)}>
        <Eye size={14} /> Peek
      </button>
    );
  }
  // deck.pop() mengambil dari belakang, jadi urutan ambil = dibalik
  const top = deck ? foe.deck.slice(-deck).reverse() : [];
  return (
    <div className="fixed inset-0 z-[56] flex items-center justify-center bg-black/70 p-4" onClick={() => setOpen(false)}>
      <div className="panel flex max-h-[80dvh] w-[94vw] md:w-max flex-col p-3" onClick={(e) => e.stopPropagation()}>
        <div className="mb-2 flex shrink-0 items-center justify-between text-sm font-extrabold">
          <span className="flex items-center gap-2"><Eye size={16} /> Visible until your turn ends</span>
          <button onClick={() => setOpen(false)} aria-label="Close"><X size={16} /></button>
        </div>
        <div className="min-h-0 overflow-y-auto">
          {hand && <Row title={`${g.names.enemy}'s hand · ${foe.hand.length} cards`} cards={foe.hand} empty="No cards in hand" />}
          {deck > 0 && (
            <Row
              title={`Top of ${g.names.enemy}'s deck`}
              cards={top}
              labels={(i) => (i === 0 ? 'Next draw' : `Draw #${i + 1}`)}
              empty="Deck is empty"
            />
          )}
        </div>
      </div>
    </div>
  );
}