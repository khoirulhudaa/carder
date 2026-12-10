import { Eye, EyeOff, Lock, User } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import PageBg from '../components/HexField.jsx';
import { sfx } from '../lib/sfx.js';
import { useAuth } from '../store/useAuth.js';

const CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID;
const GSI_SRC = 'https://accounts.google.com/gsi/client';
const INPUT = 'w-full rounded-xl border border-white/30 bg-black/35 py-3 pl-10 pr-11 text-sm text-white placeholder:text-white/50 focus:border-yellow-300 focus:outline-none';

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

  return (
    <div className="page-root relative h-[100dvh] w-full overflow-hidden text-white">
      <PageBg />
      <img src="/bg3.jpg" alt="" aria-hidden className="pointer-events-none absolute inset-0 h-full w-full object-cover" />
      <div aria-hidden className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#060c28]/60 via-[#060c28]/50 to-[#060c28]/85" />

      <div className="absolute inset-0 z-10 overflow-y-auto">
        <div className="flex min-h-full flex-col items-center justify-center gap-5 px-4 py-6">
          <h1 className="text-center text-3xl font-black tracking-tight sm:text-4xl">Duel Juara Elemen</h1>

          <div className="w-full max-w-sm space-y-4 rounded-2xl border border-white/50 bg-[#0b1740]/90 p-5">
            <div className="grid grid-cols-2 gap-1 rounded-xl bg-black/35 p-1">
              {[['login', 'Masuk'], ['register', 'Daftar']].map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  disabled={busy}
                  onClick={() => switchMode(id)}
                  className={`rounded-lg py-2 text-sm font-extrabold transition ${mode === id ? 'bg-yellow-300 text-slate-900' : 'text-white/75 hover:bg-white/10'}`}
                >
                  {label}
                </button>
              ))}
            </div>

            <form onSubmit={submit} className="space-y-3">
              <label className="relative block">
                <span className="sr-only">Username</span>
                <User size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-yellow-300" />
                <input
                  className={INPUT}
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="Username"
                  autoComplete="username"
                  autoCapitalize="none"
                  maxLength={20}
                  required
                />
              </label>

              <label className="relative block">
                <span className="sr-only">Password</span>
                <Lock size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-yellow-300" />
                <input
                  className={INPUT}
                  type={show ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Password"
                  autoComplete={isRegister ? 'new-password' : 'current-password'}
                  minLength={isRegister ? 8 : undefined}
                  required
                />
                <button
                  type="button"
                  onClick={() => setShow((v) => !v)}
                  aria-label={show ? 'Sembunyikan password' : 'Lihat password'}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-white/60 hover:text-white"
                >
                  {show ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </label>

              {isRegister && (
                <label className="relative block">
                  <span className="sr-only">Ulangi password</span>
                  <Lock size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-yellow-300" />
                  <input
                    className={INPUT}
                    type={show ? 'text' : 'password'}
                    value={confirm}
                    onChange={(e) => setConfirm(e.target.value)}
                    placeholder="Ulangi password"
                    autoComplete="new-password"
                    required
                  />
                </label>
              )}

              {error && <p role="alert" className="rounded-lg bg-red-600/40 px-3 py-2 text-xs font-bold">{error}</p>}

              <button type="submit" disabled={busy} className="btn btn-primary w-full !py-3">
                {busy ? 'Memproses…' : isRegister ? 'Buat akun' : 'Masuk'}
              </button>
            </form>

            <div className="flex items-center gap-3 text-xs text-white/60">
              <span className="h-px flex-1 bg-white/20" /> atau <span className="h-px flex-1 bg-white/20" />
            </div>

            <GoogleButton onCredential={onCredential} onError={setError} />
          </div>
        </div>
      </div>
    </div>
  );
}