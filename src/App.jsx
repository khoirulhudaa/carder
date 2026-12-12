import { useEffect, useRef, useState } from 'react';
import { InviteHost } from './components/Invites.jsx';
import { buildEnemyDeck } from './data/opponents.js';
import { bgm } from './lib/bgm.js';
import { setLastPendants } from './lib/loadout.js';
import { setMuted } from './lib/sfx.js';
import { closeSocket, getSocket } from './lib/socket.js';
import { startSync, stopSync } from './lib/sync.js';
import Collection from './screens/Collection.jsx';
import DeckBuilder from './screens/DeckBuilder.jsx';
import Duel from './screens/Duel.jsx';
import DuelSetup from './screens/DuelSetup.jsx';
import Friends from './screens/Friends.jsx';
import Fusion from './screens/Fushion.jsx';
import Gacha from './screens/Gacha.jsx';
import Leaderboard from './screens/Leaderboard.jsx';
import Login from './screens/Login.jsx';
import Menu from './screens/Menu.jsx';
import OnlineLobby from './screens/OnlineLobby.jsx';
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
  const userName = useAuth((s) => s.user?.name);
  const started = useStore((s) => s.started);
  const [loadedFor, setLoadedFor] = useState(null);
  const [loadError, setLoadError] = useState('');
  const [attempt, setAttempt] = useState(0);
  const [screen, setScreen] = useState('menu');
  const [cfg, setCfg] = useState(null);
  const prevScreen = useRef('menu');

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

  // PvP: server mengirim 'duel:start' saat lawan ditemukan, tantangan diterima,
  // atau saat kembali ke duel yang masih berjalan (refresh / koneksi putus).
  // 'duel:aborted' = server membatalkan duel karena error (tanpa poin).
  useEffect(() => {
    if (!userId || loadedFor !== userId) return undefined;
    const s = getSocket();
    const onStart = (data) => {
      setCfg({ online: data, difficulty: 'pvp', playerName: userName, nonce: data.matchId });
      setScreen('duel');
    };
    const onAborted = (data) => {
      window.alert(data?.message || 'Duel dibatalkan karena kesalahan server.');
      setCfg(null);
      setScreen('online');
    };
    s.on('duel:start', onStart);
    s.on('duel:aborted', onAborted);
    return () => {
      s.off('duel:start', onStart);
      s.off('duel:aborted', onAborted);
    };
  }, [userId, userName, loadedFor]);

  // keluar dari layar duel online: beri tahu server supaya refresh tidak membuka duel yang sudah selesai
  useEffect(() => {
    if (prevScreen.current === 'duel' && screen !== 'duel' && cfg?.online) {
      try { getSocket().emit('duel:leave'); } catch { /* socket belum siap: abaikan */ }
    }
    prevScreen.current = screen;
  }, [screen, cfg]);

  // setelah logout, login berikutnya selalu mulai dari menu
  useEffect(() => {
    if (status === 'guest') { setScreen('menu'); setCfg(null); closeSocket(); }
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

  const renderScreen = () => {
    switch (screen) {
      case 'setup':
        return (
          <DuelSetup
            onBack={back}
            onStart={(c) => {
              setLastPendants(c.pendants || (c.pendant ? [c.pendant] : []));
              setCfg(c);
              setScreen('duel');
            }}
          />
        );
      case 'online':
        return <OnlineLobby onBack={back} onDeck={() => setScreen('deck')} />;
      case 'duel':
        if (!cfg) return <Menu go={setScreen} />;
        return (
          <Duel
            key={cfg.nonce || 'duel'}
            config={cfg}
            onExit={cfg.online ? () => setScreen('online') : back}
            onRematch={cfg.online
              ? () => setScreen('online')
              : () => setCfg({ ...cfg, enemyDeck: buildEnemyDeck(cfg.enemy, cfg.difficulty), nonce: Math.random() })}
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
      // case 'fusion':
      //   return <Fusion onBack={back} />;
      case 'friends':
        return <Friends onBack={back} />;
      case 'leaderboard':
        return <Leaderboard onBack={back} />;
      default:
        return <Menu go={setScreen} />;
    }
  };

  return (
    <>
      {renderScreen()}
      {/* tantangan masuk muncul di layar mana pun, kecuali saat sedang duel */}
      {screen !== 'duel' && <InviteHost />}
    </>
  );
}