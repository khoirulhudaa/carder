import PageBg from '../components/HexField.jsx';
import { ELEMENT_LIST } from '../data/elements.js';
import { sfx } from '../lib/sfx.js';
import { useStore } from '../store/useStore.js';

// akun baru memilih satu elemen untuk deck awal
export default function StarterPick() {
  const startWith = useStore((s) => s.startWith);
  const elements = ELEMENT_LIST.filter((e) => !['neutral', 'netral'].includes(e.id));

  return (
    <div className="page-root h-[100dvh] w-full overflow-hidden text-white">
      <PageBg />
      <div className="relative z-10 h-full overflow-y-auto">
        <div className="mx-auto flex min-h-full max-w-xl flex-col items-center justify-center gap-5 px-4 py-8 text-center">
          <div>
            <h1 className="text-3xl font-black tracking-tight">Pilih elemen awalmu</h1>
            <p className="mt-1 text-sm text-white/75">Kamu mendapat satu deck dan 400 koin</p>
          </div>
          <div className="grid w-full grid-cols-2 gap-3 sm:grid-cols-3">
            {elements.map((e) => (
              <button
                key={e.id}
                onClick={() => { sfx.click(); startWith(e.id); }}
                className="flex flex-col items-center gap-2 rounded-2xl border border-white/40 bg-[#0b1740]/85 p-4 font-extrabold transition hover:-translate-y-1 hover:border-yellow-300 active:scale-95"
              >
                <span className="h-10 w-10 rounded-full ring-4 ring-white/15" style={{ background: e.color }} />
                {e.name}
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}