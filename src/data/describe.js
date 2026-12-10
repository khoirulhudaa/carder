import { CARDS } from './cards.js';
import { ELEMENTS } from './elements.js';

const TO = {
  T: 'target',
  src: 'dirinya',
  trig: 'monster pemicu',
  allEnemy: 'semua monster lawan',
  allAlly: 'semua monster sekutu',
  randBench: 'monster Bench lawan acak',
  allBench: 'semua monster Bench lawan', 
  randEnemy: 'monster lawan acak',
};

function one(e) {
  const to = e.to;
  switch (e.op) {
    case 'dmg':
      if (to === 'foe') return `Beri ${e.n} dmg ke LP lawan`;
      if (to === 'me') return `Kamu menerima ${e.n} dmg`;
      return `Beri ${e.n} dmg elemen ke ${TO[to]}`;
    case 'drainEnergy': return `Buang ${e.n} energi dari ${TO[to]}`;
    case 'gainEnergy':  return `${TO[to]} mendapat +${e.n} energi`;
    case 'heal':
      if (to === 'me') return `Pulihkan ${e.n} LP-mu`;
      if (to === 'foe') return `Lawan pulih ${e.n} LP`;
      return `Pulihkan ${e.n} HP ${TO[to]}`;
    case 'buff': {
      const parts = [];
      if (e.atk) parts.push(`+${e.atk} ATK`);
      if (e.def) parts.push(`+${e.def} DEF`);
      if (e.hp) parts.push(`+${e.hp} HP`);
      return `${TO[to]} mendapat ${parts.join(' ')}`;
    }
    case 'tbuff':
      return `${TO[to]} +${e.atk} ATK sampai akhir giliran`;
    case 'draw':
      return `Ambil ${e.n} kartu`;
    case 'mana':
      return `Dapat +${e.n} energi giliran ini`;
    case 'destroy':
      return `Hancurkan ${TO[to]}`;
    case 'stun':
      return `${TO[to]} membeku (tak bisa beraksi 1 giliran)`;
    case 'hideBoon':
      return 'Lawan tidak bisa melihat semua kartu Boon-mu';
    case 'hideBench':
      return `Lawan tidak bisa melihat kartu Bench-mu selama ${e.turns ?? 3} giliran`;
    case 'cleanseSight':
      return 'Hapus semua efek penglihatan, semuanya terlihat normal kembali';
    case 'burn':
      return `Bakar ${TO[to]} (${e.n} dmg, 3 giliran)`;
    case 'shield':
      return `Beri Perisai ke ${TO[to]}`;
    case 'token':
      return `Panggil ${CARDS[e.id].name}`;
    case 'revive':
      return `Bangkitkan 1 monster biaya ≤${e.max} dari kuburan`;
    case 'peekHand':
      return 'Lihat semua kartu di tangan lawan sampai giliranmu selesai';
    case 'peekDeck':
      return `Lihat ${e.n} kartu teratas deck lawan sampai giliranmu selesai`;
    case 'volley':
      return `Tembak ${e.times}x ke monster lawan acak, ${e.n} dmg per tembakan`;
    case 'forceSwap':
      return 'Paksa Active lawan mundur ke Bench';
    case 'search':
      return `Ambil 1 kartu ${e.el === 'netral' ? 'Trainer/Netral' : ELEMENTS[e.el]?.name ?? e.el} dari deck`;
    case 'pullEnergy':
      return `Tarik ${e.n} energi dari Bench ke monster ini`;
    case 'negate':
      return 'Batalkan aksi lawan';
    case 'bounce':
      return `Kembalikan ${TO[to]} ke tangan pemiliknya`;
    case 'discard':
      return `Lawan membuang ${e.n} kartu acak`;
    default:
      return '';
  }
}

export const describeFx = (list) => (list || []).map(one).filter(Boolean).join('. ') + '.';

const TRIGGER = {
  attack: 'Enemy Attack',
  summon: 'Enemy Summon',
  spell: 'Enemy Spell',
};

// Mengembalikan baris deskripsi [{k, text}] untuk ditampilkan di kartu
export function describeCard(c) {
  const out = [];
  
    if (c.type === 'monster') {
        if (c.onSummon) out.push({ k: 'Dipanggil', text: describeFx(c.onSummon) });
        if (c.onStart)  out.push({ k: 'Awal giliran', text: describeFx(c.onStart) });
        if (c.onAttack) out.push({ k: 'Saat menyerang', text: describeFx(c.onAttack) });
        if (c.onDeath)  out.push({ k: 'Saat mati', text: describeFx(c.onDeath) });
      }

    if (c.skill) {
    const cost = c.skill.energy?.length ?? c.skill.cost;
    out.push({ k: `Skill · ${c.skill.name} (${cost}⚡)`, text: describeFx(c.skill.fx), skill: true });
    const dr = c.skill.discard;
    if (dr) {
      const el = dr.el === 'any' ? 'apa saja' : (ELEMENTS[dr.el]?.name ?? dr.el);
      out.push({ k: 'Konsekuensi', text: `Setelah dipakai, buang ${dr.n} energi (${el}) dari kartu ini`, skill: true });
    } else if (c.rarity === 'E' || c.rarity === 'L') {
      out.push({ k: 'Konsekuensi', text: 'Energi kartu ini tidak berkurang', skill: true });
    }
  } else if (c.type === 'spell') {
    out.push({ k: 'Efek', text: describeFx(c.fx) });
  } else if (c.type === 'relic') {
    const p = [];
    if (c.atk) p.push(`+${c.atk} ATK`);
    if (c.def) p.push(`+${c.def} DEF`);
    if (c.hp) p.push(`+${c.hp} HP`);
    out.push({ k: 'Pasang ke monster', text: p.join(' ') });
  } else if (c.type === 'trap') {
    out.push({ k: TRIGGER[c.trigger], text: describeFx(c.fx) });
  } else if (c.type === 'field') {
    const a = c.aura;
    const p = [];
    if (a.atk) p.push(`+${a.atk} ATK`);
    if (a.def) p.push(`+${a.def} DEF`);
    out.push({ k: 'Aura', text: `Monster elemenmu ${p.join(' ')}` });
    if (c.onStart) out.push({ k: 'Awal giliran', text: describeFx(c.onStart) });
  }
  return out;
}