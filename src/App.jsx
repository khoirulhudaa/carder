import { useEffect, useState } from 'react';
import { buildEnemyDeck } from './data/opponents.js';
import { bgm } from './lib/bgm.js';
import { setMuted } from './lib/sfx.js';
import { startSync, stopSync } from './lib/sync.js';
import Collection from './screens/Collection.jsx';
import DeckBuilder from './screens/DeckBuilder.jsx';
import Duel from './screens/Duel.jsx';
import DuelSetup from './screens/DuelSetup.jsx';
import Friends from './screens/Friends.jsx';
import Fusion from './screens/Fushion.jsx';
import Gacha from './screens/Gacha.jsx';
import Login from './screens/Login.jsx';
import Menu from './screens/Menu.jsx';
import Rules from './screens/Rules.jsx';
import Shop from './screens/Shop.jsx';
import StarterPick from './screens/StarterPick.jsx';
import { useAuth } from './store/useAuth.js';
import { useStore } from './store/useStore.js';

export default function App() {
  const muted = useStore((s) => s.muted);
  const status = useAuth((s) => s.status);
  const init = useAuth((s) => s.init);
  const userId = useAuth((s) => s.user?.id);
  const started = useStore((s) => s.started);
  const [loadedFor, setLoadedFor] = useState(null);
  const [loadError, setLoadError] = useState('');
  const [attempt, setAttempt] = useState(0);
  const [screen, setScreen] = useState('menu');
  const [cfg, setCfg] = useState(null);

  useEffect(() => { init(); }, [init]);

  // muat progres milik akun yang sedang login
  useEffect(() => {
    if (!userId) return undefined;
    let alive = true;
    setLoadError('');
    startSync(userId)
      .then(() => { if (alive) setLoadedFor(userId); })
      .catch((err) => { if (alive) setLoadError(err.message); });
    return () => {
      alive = false;
      stopSync();
      setLoadedFor(null);
    };
  }, [userId, attempt]);

  // setelah logout, login berikutnya selalu mulai dari menu
  useEffect(() => {
    if (status === 'guest') { setScreen('menu'); setCfg(null); }
  }, [status]);

  useEffect(() => {
    setMuted(muted);
    bgm.setMuted(muted);
  }, [muted]);

  // musik latar: tegang di layar duel, tenang di semua layar lain
  useEffect(() => {
    bgm.setBase(screen === 'duel' ? 'tense' : 'menu');
  }, [screen]);

  if (status === 'loading') {
    return <div className="page-root grid h-[100dvh] place-items-center text-sm font-bold text-white">Memuat…</div>;
  }
  if (status !== 'authed') return <Login />;
  if (loadedFor !== userId) {
    return (
      <div className="page-root grid h-[100dvh] place-content-center justify-items-center gap-3 px-4 text-center text-sm font-bold text-white">
        <p>{loadError || 'Memuat progres…'}</p>
        {loadError && <button className="btn" onClick={() => setAttempt((n) => n + 1)}>Coba lagi</button>}
      </div>
    );
  }
  if (!started) return <StarterPick />;

  const back = () => setScreen('menu');

  switch (screen) {
    case 'setup':
      return <DuelSetup onBack={back} onStart={(c) => { setCfg(c); setScreen('duel'); }} />;
    case 'duel':
      return (
        <Duel
          key={cfg.nonce || 'duel'}
          config={cfg}
          onExit={back}
          onRematch={() => {
            setCfg({ ...cfg, enemyDeck: buildEnemyDeck(cfg.enemy, cfg.difficulty), nonce: Math.random() });
          }}
        />
      );
    case 'deck':
      return <DeckBuilder onBack={back} />;
    case 'collection':
      return <Collection onBack={back} />;
    case 'shop':
      return <Shop onBack={back} />;
    case 'rules':
      return <Rules onBack={back} />;
    case 'gacha':
      return <Gacha onBack={back} />;
    case 'fusion':
      return <Fusion onBack={back} />;
    case 'friends':
      return <Friends onBack={back} />;
    default:
      return <Menu go={setScreen} />;
  }
}