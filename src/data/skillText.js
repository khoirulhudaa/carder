// src/data/skillText.js — angka damage & deskripsi skill untuk ditampilkan di kartu
import { CARDS } from './cards.js';
import { ELEMENTS } from './elements.js';

const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);

// Angka besar di kanan nama skill = damage utama (efek dmg pertama).
export function skillDamage(sk) {
  const list = sk?.fx || [];
  const first = list.find((e) => e.op === 'dmg' && e.to !== 'foe' && e.to !== 'trig') || list.find((e) => e.op === 'dmg');
  return first ? first.n : null;
}

const targetName = (to, sk) => ({
  T: sk.t === 'allyMonster' ? 'monster sekutu target' : 'monster target',
  src: 'monster ini',
  allEnemy: 'semua monster lawan',
  allAlly: 'semua monster sekutu',
  randEnemy: '1 monster lawan acak',
  foe: 'LP lawan',
  me: 'LP-mu',
  trig: 'monster pemicu',
}[to] || 'target');

// Deskripsi efek skill dalam bahasa Indonesia, dibuat dari data efeknya.
export function skillDesc(card) {
  const sk = card?.skill;
  if (!sk) return '';
  const parts = [];
  let firstDmg = true;
  for (const e of sk.fx || []) {
    const t = targetName(e.to, sk);
    switch (e.op) {
      case 'dmg':
        if (firstDmg) { parts.push(`Serang ${t}.`); firstDmg = false; }
        else parts.push(`Beri ${e.n} damage ke ${t}.`);
        break;
      case 'heal': parts.push(e.to === 'me' ? `Pulihkan ${e.n} LP-mu.` : `Pulihkan ${e.n} HP ${t}.`); break;
      case 'buff': {
        const b = [e.atk && `+${e.atk} ATK`, e.def && `+${e.def} DEF`, e.hp && `+${e.hp} HP`].filter(Boolean).join(', ');
        parts.push(`${cap(t)} mendapat ${b}.`);
        break;
      }
      case 'tbuff': parts.push(`${cap(t)} +${e.atk} ATK giliran ini.`); break;
      case 'stun': parts.push(`Bekukan ${t}.`); break;
      case 'burn': parts.push(`Bakar ${t} (${e.n} × 3 giliran).`); break;
      case 'shield': parts.push(`Beri perisai ke ${t}.`); break;
      case 'draw': parts.push(`Tarik ${e.n} kartu.`); break;
      case 'mana': parts.push(`Dapat ${e.n} mana.`); break;
      case 'destroy': parts.push(`Hancurkan ${t}.`); break;
      case 'bounce': parts.push(`Kembalikan ${t} ke tangan.`); break;
      case 'discard': parts.push(`Lawan membuang ${e.n} kartu.`); break;
      case 'revive': parts.push('Bangkitkan monster dari buangan.'); break;
      case 'token': parts.push(`Panggil ${CARDS[e.id]?.name ?? 'token'}.`); break;
      default: break;
    }
  }
  if (sk.discard) {
    const el = sk.discard.el === 'any' ? 'apa saja' : (ELEMENTS[sk.discard.el]?.name ?? sk.discard.el);
    parts.push(`Buang ${sk.discard.n} energi ${el} dari monster ini.`);
  }
  return parts.join(' ');
}