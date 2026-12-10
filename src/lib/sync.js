import { SAVE_FIELDS, snapshot, useStore } from '../store/useStore.js';
import { api } from './api.js';

const LEGACY_KEY = 'elementra-save-v1'; // save lama sebelum ada akun
const cacheKey = (id) => `elementra-pending:${id}`; // perubahan yang belum sampai server

let session = 0;
let userId = null;
let rev = 0;
let dirty = false;
let timer = null;
let saving = null;
let unsubscribe = null;

const read = (key) => { try { return JSON.parse(localStorage.getItem(key)); } catch { return null; } };
const write = (key, value) => { try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* penuh/diblokir */ } };
const remove = (key) => { try { localStorage.removeItem(key); } catch { /* abaikan */ } };

const keepLocal = () => write(cacheKey(userId), { rev, data: snapshot(useStore.getState()) });

function schedule(delay = 800) {
  clearTimeout(timer);
  timer = setTimeout(flush, delay);
}

function markDirty() {
  dirty = true;
  keepLocal();
  schedule();
}

async function save(mine) {
  while (dirty && mine === session) {
    dirty = false;
    try {
      const res = await api('/progress', { userId, rev, progress: snapshot(useStore.getState()) }, 'PUT');
      if (mine !== session) return;
      rev = res.rev;
      if (dirty) keepLocal();
      else remove(cacheKey(userId));
    } catch (err) {
      if (mine !== session) return;
      if ([401, 403, 409].includes(err.status)) {
        // 409: perangkat lain menyimpan lebih dulu, muat ulang dan pakai data server
        if (err.status === 409) remove(cacheKey(userId));
        window.location.reload();
      } else {
        dirty = true;
        schedule(5000); // offline: coba lagi
      }
      return;
    }
  }
}

export function flush() {
  clearTimeout(timer);
  if (!saving && dirty) saving = save(session).finally(() => { saving = null; });
  return saving || Promise.resolve();
}

export function stopSync() {
  session += 1;
  clearTimeout(timer);
  unsubscribe?.();
  unsubscribe = null;
  saving = null;
  dirty = false;
  userId = null;
  useStore.getState().load(null);
}

export async function startSync(id) {
  stopSync();
  const mine = session;
  const server = await api('/progress');
  if (mine !== session) return;

  userId = id;
  rev = server.rev;
  let data = server.progress;
  let upload = false;

  const pending = read(cacheKey(id));
  const legacy = read(LEGACY_KEY);
  if (pending && pending.rev === rev) {
    data = pending.data;
    upload = true;
  } else if (!data && legacy?.state?.started) {
    // akun pertama yang login di browser ini mewarisi progres lama
    data = legacy.state;
    upload = true;
    write(`${LEGACY_KEY}:backup`, legacy);
    remove(LEGACY_KEY);
  } else {
    remove(cacheKey(id));
  }

  useStore.getState().load(data);
  unsubscribe = useStore.subscribe((s, prev) => {
    if (SAVE_FIELDS.some((k) => s[k] !== prev[k])) markDirty();
  });
  if (upload) markDirty();
  useStore.getState().grantNewCards();
}