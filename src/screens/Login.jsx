import { ArrowRight, Check, Eye, EyeOff, Loader2, Lock, Swords, User } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import clsx from 'clsx';
import { BTN, BTN_ON, BTN_PINK } from '../components/PageShell.jsx';
import { sfx } from '../lib/sfx.js';
import { useAuth } from '../store/useAuth.js';

const CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID;
const GSI_SRC = 'https://accounts.google.com/gsi/client';
const INPUT = 'peer h-12 w-full border-b-4 border-transparent bg-white pl-11 pr-12 text-base text-[#17235c] outline-none transition placeholder:text-[#17235c]/45 focus:border-pink-500 sm:text-sm';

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
        shape: 'rectangular',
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
    return <p className="text-center text-xs text-[#17235c]/60">Login Google belum aktif: isi VITE_GOOGLE_CLIENT_ID</p>;
  }
  // color-scheme light supaya iframe Google tidak diberi latar putih kotak
  return <div ref={ref} className="flex min-h-[44px] w-full justify-center" style={{ colorScheme: 'light' }} />;
}

// input dengan ikon di kiri dan slot tombol di kanan
function Field({ label, icon: Icon, right, ...props }) {
  return (
    <div className="relative">
      <input className={INPUT} aria-label={label} placeholder={label} required {...props} />
      <Icon size={17} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-[#17235c]/45 transition peer-focus:text-pink-500" />
      {right && <div className="absolute right-2 top-1/2 -translate-y-1/2">{right}</div>}
    </div>
  );
}

function Hint({ ok, children }) {
  return (
    <li className={`flex items-center gap-1.5 transition ${ok ? 'text-emerald-700' : 'text-[#17235c]/45'}`}>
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
      className="grid h-9 w-9 place-items-center text-[#17235c]/50 transition hover:bg-[#17235c]/10 hover:text-[#17235c] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#35f2c0]"
    >
      {show ? <EyeOff size={17} /> : <Eye size={17} />}
    </button>
  );

  return (
    <div className="fifa page-root relative h-[100dvh] w-full overflow-hidden text-white">
      <img src="/bg3.jpg" alt="" aria-hidden className="pointer-events-none absolute inset-0 h-full w-full object-cover" />
      <div aria-hidden className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#2a3578]/85 via-[#4a5aa8]/65 to-[#1c2560]/90" />
      <style>{`
        @keyframes lg-in { from { opacity: 0; transform: translateY(18px) scale(.97); } to { opacity: 1; transform: none; } }
        @media (prefers-reduced-motion: reduce) { .lg-anim { animation: none !important; } }
      `}</style>

      <div className="absolute inset-0 z-10 overflow-y-auto">
        <div className="flex min-h-full items-center justify-center px-3 py-6">
          <div className="lg-anim w-full max-w-4xl h-max bg-white/20 p-2 sm:p-4" style={{ animation: 'lg-in .5s ease-out both' }}>
            <div className="grid gap-2 md:grid-cols-2 h-full">
              {/* kotak judul, seperti kotak featured di menu */}
              <div className="relative flex flex-col justify-between overflow-hidden bg-[#1b4fd8] p-5 md:p-7">
                <div className="relative z-10">
                  <p className="text-3xl font-black italic tracking-tight text-[#35f2c0] md:text-4xl">ASTRALPACK</p>
                  {/* <h1 className="mt-2 text-xl font-black uppercase leading-tight tracking-tight text-[#35f2c0] md:mt-6 md:text-3xl">
                    {isRegister ? 'Buat akun duelist' : 'Selamat datang, Duelist'}
                  </h1> */}
                  <p className="mt-1 text-sm text-white/80">{isRegister ? 'Daftar dulu, lalu mulai bertarung' : 'Masuk untuk melanjutkan duelmu'}</p>
                </div>
                <Swords aria-hidden strokeWidth={1.25} className="absolute -bottom-4 -right-4 h-32 w-32 text-white/20 md:h-56 md:w-56" />
              </div>

              <div className="bg-[#eef1f9] text-[#17235c]">
                <div className="flex h-11 bg-white">
                  {[['login', 'Masuk'], ['register', 'Daftar']].map(([id, label]) => (
                    <button
                      key={id}
                      type="button"
                      disabled={busy}
                      aria-pressed={mode === id}
                      onClick={() => switchMode(id)}
                      className={clsx(mode === id ? BTN_ON : BTN, 'flex-1')}
                    >
                      {label}
                    </button>
                  ))}
                </div>

                <div className="space-y-4 p-5">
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

                  {error && <p role="alert" className="border-l-4 border-red-600 bg-red-100 px-3 py-2.5 text-xs font-bold text-red-700">{error}</p>}

                  <button type="submit" disabled={busy} className={clsx(BTN_PINK, 'group h-12 w-full !text-base !font-black')}>
                    {busy ? (
                      <><Loader2 size={18} className="animate-spin" /> Memproses…</>
                    ) : (
                      <>{isRegister ? 'Buat akun' : 'Masuk'} <ArrowRight size={18} className="transition-transform group-hover:translate-x-1" /></>
                    )}
                  </button>
                </form>

                <div className="flex items-center gap-3 text-[11px] font-bold uppercase tracking-widest text-[#17235c]/50">
                  <span className="h-px flex-1 bg-[#17235c]/20" />
                  atau
                  <span className="h-px flex-1 bg-[#17235c]/20" />
                </div>

                <GoogleButton onCredential={onCredential} onError={setError} />
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}