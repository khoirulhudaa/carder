import { useEffect, useState } from 'react';
import { buildEnemyDeck } from './data/opponents.js';
import { bgm } from './lib/bgm.js';
import { setMuted } from './lib/sfx.js';
import Collection from './screens/Collection.jsx';
import DeckBuilder from './screens/DeckBuilder.jsx';
import Duel from './screens/Duel.jsx';
import DuelSetup from './screens/DuelSetup.jsx';
import Fusion from './screens/Fushion.jsx';
import Gacha from './screens/Gacha.jsx';
import Login from './screens/Login.jsx';
import Menu from './screens/Menu.jsx';
import Rules from './screens/Rules.jsx';
import Shop from './screens/Shop.jsx';
import { useAuth } from './store/useAuth.js';
import { useStore } from './store/useStore.js';

export default function App() {
  const muted = useStore((s) => s.muted);
  const status = useAuth((s) => s.status);
  const init = useAuth((s) => s.init);
  const [screen, setScreen] = useState('menu');
  const [cfg, setCfg] = useState(null);

  useEffect(() => { init(); }, [init]);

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

  // if (!started) return <StarterPick />;

  if (status === 'loading') {
    return <div className="page-root grid h-[100dvh] place-items-center text-sm font-bold text-white">Memuat…</div>;
  }
  if (status !== 'authed') return <Login />;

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
    default:
      return <Menu go={setScreen} />;
  }
}