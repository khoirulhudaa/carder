// src/lib/loadout.js
// Deck + pendant yang dibawa ke duel online (dipakai lobby, tombol Tantang, dan notifikasi).
import { useStore } from '../store/useStore.js';

let lastPendants = [];
try { lastPendants = JSON.parse(localStorage.getItem('duel:pendants') || '[]'); } catch { /* ignore */ }

// dipanggil App saat DuelSetup dimulai, supaya pendant pilihan terakhir ikut ke PvP
export function setLastPendants(list) {
  lastPendants = Array.isArray(list) ? list.filter(Boolean) : [];
  try { localStorage.setItem('duel:pendants', JSON.stringify(lastPendants)); } catch { /* ignore */ }
}

export function getLoadout() {
  const { decks, activeDeck } = useStore.getState();
  const deck = decks.find((d) => d.id === activeDeck) || decks[0];
  return { deck: deck?.cards ?? [], pendants: lastPendants };
}