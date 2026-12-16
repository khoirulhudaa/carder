import clsx from 'clsx';
import { Info } from 'lucide-react';
import { memo } from 'react';
import Card from './Card.jsx';

const MemoCard = memo(Card);

// satu item dibungkus memo: render ulang hanya kalau datanya berubah
const Item = memo(function Item({ id, badge, dim, onPick, onInfo }) {
  return (
    <div className="group relative flex justify-center">
      <div className={clsx('tcg-cardframe w-full max-w-[150px] transition', dim && 'is-dim', onPick && 'cursor-pointer hover:-translate-y-1')}>
        {/* HP: 1em = 10% lebar kolom (kartu 10em x 16em), jadi kartu pas selebar kolom dengan rasio asli (tidak gepeng).
            sm ke atas: ukuran font tetap, lebar kartu mengikuti kolom seperti sebelumnya. */}
        <div className="max-sm:[container-type:inline-size] sm:[&>*]:!w-full" onClick={() => onPick && onPick(id)}>
          <MemoCard id={id} size="md" className="max-sm:!text-[length:10cqw] sm:!text-[12px]" />
        </div>
        {badge != null && <span className="tcg-count">{badge}</span>}
        {onInfo && (
          <button
            onClick={(e) => { e.stopPropagation(); onInfo(id); }}
            aria-label="Detail"
            className="absolute right-1 top-1 flex h-5 w-5 items-center justify-center rounded-full bg-black/60 text-white opacity-90 transition hover:bg-black/80 sm:h-6 sm:w-6"
          >
            <Info size={12} />
          </button>
        )}
      </div>
    </div>
  );
});

/* Grid kartu ala "Card Library" TCG Live.
   items: [{ id, badge, dim }]   onPick(id)   onInfo(id)
   HP: 3 kolom (dulu 2 kolom di bawah 420px). */
export default function CardGrid({ items, onPick, onInfo }) {
  return (
    <div className="grid grid-cols-3 gap-x-2 gap-y-4 p-2 pb-6 sm:grid-cols-4 sm:gap-x-3 sm:gap-y-5 sm:p-3 lg:grid-cols-5 xl:grid-cols-6">
      {items.map((it) => (
        <Item key={it.id} id={it.id} badge={it.badge} dim={it.dim} onPick={onPick} onInfo={onInfo} />
      ))}
    </div>
  );
}