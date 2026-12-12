import clsx from 'clsx';
import { Search, Trophy, UserCheck, UserPlus } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import PageShell, { BTN, BTN_ON, BTN_PINK, ConfirmModal } from '../components/PageShell.jsx';
import { api } from '../lib/api.js';
import { sfx } from '../lib/sfx.js';
import { ChallengeButton, PresenceDot, usePresence } from '../components/Invites.jsx';

const TABS = [
  { id: 'mutual', label: 'Mutual', test: (u) => u.following && u.follower, empty: 'Belum ada mutual. Cari pemain lalu saling follow.' },
  { id: 'followers', label: 'Pengikut', test: (u) => u.follower, empty: 'Belum ada yang mengikutimu.' },
  { id: 'following', label: 'Mengikuti', test: (u) => u.following, empty: 'Kamu belum mengikuti siapa pun.' },
  { id: 'search', label: 'Cari' },
];

function Avatar({ user }) {
  const [broken, setBroken] = useState(false);
  if (user.avatar && !broken) {
    return <img src={user.avatar} alt="" referrerPolicy="no-referrer" onError={() => setBroken(true)} className="h-11 w-11 shrink-0 object-cover" />;
  }
  return <span className="grid h-11 w-11 shrink-0 place-items-center bg-[#1f2f7a] text-lg font-black uppercase text-white">{user.username[0]}</span>;
}

function PlayerRow({ user, busy, onToggle, presence }) {
  const mutual = user.following && user.follower;
  const label = user.following ? (mutual ? 'Mutual' : 'Mengikuti') : user.follower ? 'Follow balik' : 'Follow';
  const Icon = user.following ? UserCheck : UserPlus;
  const online = presence?.online.has(user.id) ?? false;
  const inDuel = presence?.busy.has(user.id) ?? false;
  return (
    <li className="flex items-center gap-3 bg-[#eef1f9] p-3 text-[#17235c]">
      <Avatar user={user} />
      <div className="min-w-0 flex-1">
        <p className="flex items-center gap-1.5 text-sm font-extrabold">
          {mutual && <PresenceDot online={online} busy={inDuel} />}
          <span className="truncate">{user.name}</span>
        </p>
        <p className="truncate text-xs text-[#17235c]/60">@{user.username}</p>
        {user.stats && (
          <p className="mt-0.5 flex items-center gap-1 text-xs font-bold text-pink-600">
            <Trophy size={12} /> Level {user.stats.level} · {user.stats.wins} menang
          </p>
        )}
      </div>
      <div className="flex shrink-0 items-center gap-2">
        {mutual && <ChallengeButton user={user} online={online} busy={inDuel} />}
        <button
          disabled={busy}
          onClick={() => onToggle(user)}
          aria-label={label}
          title={label}
          className={clsx(user.following ? BTN : BTN_PINK, 'h-9 shrink-0 !gap-1.5 px-3')}
        >
          <Icon size={14} />
          <span className={mutual ? 'hidden sm:inline' : undefined}>{label}</span>
        </button>
      </div>
    </li>
  );
}

export default function Friends({ onBack }) {
  const [tab, setTab] = useState('mutual');
  const [people, setPeople] = useState(null); // semua relasi saya
  const [query, setQuery] = useState('');
  const [results, setResults] = useState(null);
  const [busyId, setBusyId] = useState(null);
  const [error, setError] = useState('');
  const [unfollow, setUnfollow] = useState(null); // pemain yang akan di-unfollow
  const mutualIds = (people || []).filter((u) => u.following && u.follower).map((u) => u.id);
  const presence = usePresence(mutualIds);

  const refresh = useCallback(async () => {
    const { users } = await api('/social');
    setPeople(users);
  }, []);

  useEffect(() => {
    refresh().catch((err) => setError(err.message));
  }, [refresh]);

  // cari otomatis, menunggu sebentar setelah mengetik
  useEffect(() => {
    const q = query.trim();
    if (q.length < 2) { setResults(null); return undefined; }
    let alive = true;
    const t = setTimeout(async () => {
      try {
        const { users } = await api(`/social/search?q=${encodeURIComponent(q)}`);
        if (alive) { setResults(users); setError(''); }
      } catch (err) {
        if (alive) setError(err.message);
      }
    }, 350);
    return () => { alive = false; clearTimeout(t); };
  }, [query]);

  const apply = async (user) => {
    sfx.click();
    setBusyId(user.id);
    setError('');
    try {
      await api(`/social/follow/${user.id}`, undefined, user.following ? 'DELETE' : 'POST');
      setResults((list) => list?.map((u) => (u.id === user.id ? { ...u, following: !user.following } : u)) ?? null);
      await refresh();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusyId(null);
    }
  };

  const toggle = (user) => (user.following ? setUnfollow(user) : apply(user));

  const current = TABS.find((t) => t.id === tab);
  const list = tab === 'search' ? results : people?.filter(current.test);
  const emptyText = tab === 'search'
    ? (query.trim().length < 2 ? 'Ketik minimal 2 huruf username.' : results ? 'Pemain tidak ditemukan.' : 'Mencari…')
    : (people ? current.empty : error ? '' : 'Memuat…');

  return (
    <PageShell title="Teman" onBack={onBack}>
      <div className="flex min-h-0 w-full flex-1 flex-col gap-2">
        <div className='px-3 pt-1'>
          <nav className="flex h-11 shrink-0 mb-3 bg-white/90">
            {TABS.map((t) => (
              <button
                key={t.id}
                onClick={() => { sfx.click(); setTab(t.id); setError(''); }}
                aria-pressed={tab === t.id}
                className={clsx(tab === t.id ? BTN_ON : BTN, 'flex-1 !gap-1')}
              >
                {t.label}
                {t.test && people && <span className="tabular-nums opacity-70">{people.filter(t.test).length}</span>}
              </button>
            ))}
          </nav>

          {tab === 'search' && (
            <label className="relative block">
              <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#17235c]/60" />
              <input
                autoFocus
                value={query}
                onChange={(e) => { setQuery(e.target.value); setResults(null); }}
                placeholder="Cari username…"
                aria-label="Cari username"
                autoCapitalize="none"
                maxLength={20}
                className="h-11 w-full border-b-4 border-transparent bg-white pl-10 pr-3 text-base text-[#17235c] outline-none placeholder:text-[#17235c]/45 focus:border-pink-500 sm:text-sm"
              />
            </label>
          )}

          {error && <p role="alert" className="border-l-4 border-red-600 bg-red-100 px-3 py-2 text-xs font-bold text-red-700">{error}</p>}

          <ul className="grid min-h-0 flex-1 content-start gap-2 overflow-y-auto lg:grid-cols-2">
            {list?.map((u) => <PlayerRow key={u.id} user={u} busy={busyId === u.id} onToggle={toggle} presence={presence} />)}
            {!list?.length && <li className="col-span-full p-8 text-center text-sm text-white/80">{emptyText}</li>}
          </ul>
        </div>

      </div>

      {unfollow && (
        <ConfirmModal
          title="Berhenti Mengikuti"
          text={`Berhenti mengikuti @${unfollow.username}?`}
          yes="Berhenti"
          danger
          onYes={() => apply(unfollow)}
          onClose={() => setUnfollow(null)}
        />
      )}
    </PageShell>
  );
}