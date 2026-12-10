import { ArrowRight, Check, Eye, EyeOff, Loader2, Lock, Swords, User } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import PageBg from '../components/HexField.jsx';
import { sfx } from '../lib/sfx.js';
import { useAuth } from '../store/useAuth.js';

const CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID;
const GSI_SRC = 'https://accounts.google.com/gsi/client';
const INPUT = 'peer h-12 w-full rounded-xl border border-white/10 bg-white/[0.06] pl-11 pr-12 text-base text-white outline-none transition placeholder:text-white/40 hover:border-white/25 focus:border-yellow-300/80 focus:bg-white/10 focus:ring-4 focus:ring-yellow-300/15 sm:text-sm';

// tombol resmi Google (Google Identity Services)
function GoogleButton({ onCredential, onError }) {
  const ref = useRef(null);

  useEffect(() => {
    if (!CLIENT_ID) return undefined;
    const render = () => {
      if (!window.google || !ref.current) return;
      window.google.accounts.id.initialize({
        client_id: CLIENT_ID,
        callback: (res) => onCredential(res.credential),
      });
      ref.current.innerHTML = '';
      window.google.accounts.id.renderButton(ref.current, {
        theme: 'outline',
        size: 'large',
        shape: 'pill',
        text: 'continue_with',
        width: Math.min(320, ref.current.offsetWidth),
      });
    };

    if (window.google) { render(); return undefined; }
    let script = document.querySelector(`script[src="${GSI_SRC}"]`);
    if (!script) {
      script = document.createElement('script');
      script.src = GSI_SRC;
      script.async = true;
      document.head.appendChild(script);
    }
    const fail = () => { script.remove(); onError('Gagal memuat tombol Google'); };
    script.addEventListener('load', render);
    script.addEventListener('error', fail);
    return () => {
      script.removeEventListener('load', render);
      script.removeEventListener('error', fail);
    };
  }, [onCredential, onError]);

  if (!CLIENT_ID) {
    return <p className="text-center text-xs text-white/60">Login Google belum aktif: isi VITE_GOOGLE_CLIENT_ID</p>;
  }
  // color-scheme light supaya iframe Google tidak diberi latar putih kotak
  return <div ref={ref} className="flex min-h-[44px] w-full justify-center" style={{ colorScheme: 'light' }} />;
}

// input dengan ikon di kiri dan slot tombol di kanan
function Field({ label, icon: Icon, right, ...props }) {
  return (
    <div className="relative">
      <input className={INPUT} aria-label={label} placeholder={label} required {...props} />
      <Icon size={17} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-white/45 transition peer-focus:text-yellow-300" />
      {right && <div className="absolute right-2 top-1/2 -translate-y-1/2">{right}</div>}
    </div>
  );
}

function Hint({ ok, children }) {
  return (
    <li className={`flex items-center gap-1.5 transition ${ok ? 'text-emerald-300' : 'text-white/45'}`}>
      <Check size={13} /> {children}
    </li>
  );
}

export default function Login() {
  const { login, register, google, error: initError } = useAuth();
  const [mode, setMode] = useState('login'); // 'login' | 'register'
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(initError);
  const isRegister = mode === 'register';

  const run = async (fn) => {
    setError('');
    setBusy(true);
    try {
      await fn();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  // referensi tetap, supaya tombol Google tidak dirender ulang tiap ketikan
  const onCredential = useRef((credential) => run(() => google(credential))).current;

  const submit = (e) => {
    e.preventDefault();
    sfx.click();
    if (isRegister && password !== confirm) { setError('Konfirmasi password tidak sama'); return; }
    run(() => (isRegister ? register : login)(username, password));
  };

  const switchMode = (m) => { sfx.click(); setMode(m); setError(''); setConfirm(''); };

  const eye = (
    <button
      type="button"
      onClick={() => setShow((v) => !v)}
      aria-label={show ? 'Sembunyikan password' : 'Lihat password'}
      className="grid h-9 w-9 place-items-center rounded-lg text-white/50 transition hover:bg-white/10 hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-yellow-300"
    >
      {show ? <EyeOff size={17} /> : <Eye size={17} />}
    </button>
  );

  return (
    <div className="page-root relative h-[100dvh] w-full overflow-hidden text-white">
      <PageBg />
      <img src="/bg3.jpg" alt="" aria-hidden className="pointer-events-none absolute inset-0 h-full w-full object-cover" />
      <div aria-hidden className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(6,12,40,.35)_0%,rgba(6,12,40,.9)_100%)]" />
      <style>{`
        @keyframes lg-in { from { opacity: 0; transform: translateY(18px) scale(.97); } to { opacity: 1; transform: none; } }
        @media (prefers-reduced-motion: reduce) { .lg-anim { animation: none !important; } }
      `}</style>

      <div className="absolute inset-0 z-10 overflow-y-auto">
        <div className="flex min-h-full items-center justify-center px-4 pb-8 pt-12">
          <div className="lg-anim relative w-full max-w-[400px]" style={{ animation: 'lg-in .5s ease-out both' }}>
            {/* lencana di atas kartu */}
            <div className="absolute -top-8 left-1/2 z-10 grid h-16 w-16 -translate-x-1/2 rotate-45 place-items-center rounded-2xl bg-gradient-to-br from-[#ffe27a] via-[#f9981a] to-[#e2650c] shadow-[0_0_32px_rgba(249,152,26,.55)] ring-4 ring-[#0b1740]">
              <Swords size={28} className="-rotate-45 text-white drop-shadow" />
            </div>

            {/* bingkai gradien */}
            <div className="rounded-[28px] bg-gradient-to-b from-yellow-200/60 via-white/10 to-cyan-300/40 p-px shadow-[0_24px_60px_rgba(0,0,0,.55)]">
              <div className="space-y-5 rounded-[27px] bg-[#0a1338]/85 px-5 pb-6 pt-12 backdrop-blur-xl sm:px-7">
                <div className="text-center">
                  <h1 className="text-2xl font-black tracking-tight">{isRegister ? 'Buat akun duelist' : 'Selamat datang, Duelist'}</h1>
                  <p className="mt-1 text-sm text-white/55">{isRegister ? 'Daftar dulu, lalu mulai bertarung' : 'Masuk untuk melanjutkan duelmu'}</p>
                </div>

                {/* tab dengan penanda yang bergeser */}
                <div className="relative grid grid-cols-2 rounded-xl bg-black/40 p-1">
                  <span
                    aria-hidden
                    className={`absolute inset-y-1 left-1 w-[calc(50%-0.25rem)] rounded-lg bg-white/[0.14] ring-1 ring-white/20 transition-transform duration-300 ${isRegister ? 'translate-x-full' : ''}`}
                  />
                  {[['login', 'Masuk'], ['register', 'Daftar']].map(([id, label]) => (
                    <button
                      key={id}
                      type="button"
                      disabled={busy}
                      aria-pressed={mode === id}
                      onClick={() => switchMode(id)}
                      className={`relative rounded-lg py-2 text-sm font-extrabold transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-yellow-300 ${mode === id ? 'text-yellow-300' : 'text-white/55 hover:text-white'}`}
                    >
                      {label}
                    </button>
                  ))}
                </div>

                <form onSubmit={submit} className="space-y-3">
                  <Field label="Username" icon={User} value={username} onChange={(e) => setUsername(e.target.value)} autoComplete="username" autoCapitalize="none" maxLength={20} />
                  <Field
                    label="Password"
                    icon={Lock}
                    right={eye}
                    type={show ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    autoComplete={isRegister ? 'new-password' : 'current-password'}
                    minLength={isRegister ? 8 : undefined}
                  />
                  {isRegister && (
                    <>
                      <Field label="Ulangi password" icon={Lock} type={show ? 'text' : 'password'} value={confirm} onChange={(e) => setConfirm(e.target.value)} autoComplete="new-password" />
                      <ul className="flex flex-wrap gap-x-4 gap-y-1 px-1 text-xs font-bold">
                        <Hint ok={password.length >= 8}>Minimal 8 karakter</Hint>
                        <Hint ok={!!confirm && password === confirm}>Password sama</Hint>
                      </ul>
                    </>
                  )}

                  {error && <p role="alert" className="rounded-xl border border-red-400/40 bg-red-500/20 px-3 py-2.5 text-xs font-bold text-red-100">{error}</p>}

                  <button
                    type="submit"
                    disabled={busy}
                    className="group flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-b from-[#ffd35a] via-[#f9981a] to-[#e2650c] text-base font-black text-white shadow-[0_4px_0_#7a3405,0_10px_24px_rgba(249,152,26,.35)] transition [text-shadow:0_1px_2px_rgba(122,52,5,.8)] hover:brightness-110 active:translate-y-1 active:shadow-[0_0_0_#7a3405] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-yellow-300 disabled:cursor-wait disabled:opacity-70"
                  >
                    {busy ? (
                      <><Loader2 size={18} className="animate-spin" /> Memproses…</>
                    ) : (
                      <>{isRegister ? 'Buat akun' : 'Masuk'} <ArrowRight size={18} className="transition-transform group-hover:translate-x-1" /></>
                    )}
                  </button>
                </form>

                <div className="flex items-center gap-3 text-[11px] font-bold uppercase tracking-widest text-white/40">
                  <span className="h-px flex-1 bg-gradient-to-r from-transparent to-white/25" />
                  atau
                  <span className="h-px flex-1 bg-gradient-to-l from-transparent to-white/25" />
                </div>

                <GoogleButton onCredential={onCredential} onError={setError} />
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}