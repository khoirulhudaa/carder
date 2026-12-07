const LABEL_MAP = [
  [/awal\s*giliran/i, 'Turn Start'],
  [/akhir\s*giliran/i, 'Turn End'],
  [/dipanggil/i, 'Ability'],
  [/mati/i, 'Deathrattle'],
  [/aura/i, 'Aura'],
  [/pasif/i, 'Passive'],
  [/serang/i, 'On Attack'],
  [/jebakan|pemicu/i, 'Trigger'],
  [/pasang|perlengkapan|equip/i, 'Equip'],
  [/medan|field/i, 'Field'],
  [/efek/i, 'Effect'],
];

export const labelEN = (k, fallback = 'Effect') => {
  const t = (k || '').trim();
  if (!t) return fallback;
  const hit = LABEL_MAP.find(([re]) => re.test(t));
  return hit ? hit[1] : t;
};