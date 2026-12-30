(() => {
'use strict';

const $ = sel => document.querySelector(sel);
const el = (tag, cls, text) => {
  const node = document.createElement(tag);
  if (cls) node.className = cls;
  if (text != null) node.textContent = text;
  return node;
};

const W = 800, H = 600;
const WS_URL = (location.protocol === 'https:' ? 'wss://' : 'ws://') + location.host + '/ws';
const REDUCED_MOTION = !!window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;

// ─────────────────────────── Avatars ───────────────────────────

const INK = '#23233a';
const line = d => `<path d="${d}" fill="none" stroke="${INK}" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>`;
const shape = (d, fill) => `<path d="${d}" fill="${fill}" stroke="${INK}" stroke-width="3.5" stroke-linejoin="round"/>`;
const dot = (x, y, r = 4.5) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${INK}"/>`;
const ball = (x, y, r, fill) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" stroke="${INK}" stroke-width="3"/>`;
const thin = d => `<path d="${d}" fill="none" stroke="${INK}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>`;
const box = (x, y, w, h, r, fill) =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}" stroke="${INK}" stroke-width="3.5"/>`;
const oval = (x, y, rx, ry, fill) =>
  `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${fill}" stroke="${INK}" stroke-width="3.5"/>`;
const tint = (x, y, r, fill) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" opacity=".55"/>`;
const stick = (d, fill, w = 3.5) =>
  `<path d="${d}" fill="none" stroke="${INK}" stroke-width="${w + 3.5}" stroke-linecap="round"/>` +
  `<path d="${d}" fill="none" stroke="${fill}" stroke-width="${w}" stroke-linecap="round"/>`;
const both = svg => svg + `<g transform="matrix(-1 0 0 1 100 0)">${svg}</g>`;   // mirrored left and right
const head = fill => `<circle cx="50" cy="58" r="35" fill="${fill}" stroke="${INK}" stroke-width="4"/>`;

const AVATAR = {
  color: ['#ff6b6b', '#ff9f43', '#ffd23f', '#9be564', '#2ed573', '#1dd1a1', '#48dbfb',
          '#54a0ff', '#a29bfe', '#e056fd', '#ff8cc6', '#c8d6e5', '#c69c6d'],
  eyes: [
    dot(38, 52) + dot(62, 52),
    ball(38, 51, 9, '#fff') + dot(40, 52, 4) + ball(62, 51, 9, '#fff') + dot(64, 52, 4),
    line('M31 54q7-9 14 0') + line('M55 54q7-9 14 0'),
    line('M31 52h14') + line('M55 52h14'),
    dot(38, 52) + line('M55 54q7-9 14 0'),
    dot(38, 53) + dot(62, 53) + line('M30 42l13 5') + line('M70 42l-13 5'),
    ball(50, 50, 11, '#fff') + dot(50, 51, 5),
    ball(38, 51, 9, '#fff') + dot(35, 49, 4) + ball(62, 51, 9, '#fff') + dot(59, 49, 4),
  ],
  mouth: [
    line('M38 70q12 11 24 0'),
    shape('M36 68h28q-1 15-14 15q-13 0-14-15z', '#7a1f2b'),
    line('M40 73h20'),
    `<ellipse cx="50" cy="74" rx="5" ry="6.5" fill="#7a1f2b" stroke="${INK}" stroke-width="3.5"/>`,
    line('M38 70q12 11 24 0') + shape('M46 75v5a5 5 0 0 0 10 0v-5z', '#ff7a90'),
    line('M38 77q12-10 24 0'),
    `<rect x="37" y="67" width="26" height="12" rx="4" fill="#fff" stroke="${INK}" stroke-width="3.5"/>` +
      `<path d="M45.7 67v12M54.3 67v12" stroke="${INK}" stroke-width="2.5"/>`,
    line('M40 73q13 5 22-6'),
  ],
  acc: [
    '',
    shape('M22 37q0-27 28-27q28 0 28 27z', '#e74c3c') + shape('M74 30q14-1 20 7H76z', '#c0392b'),
    shape('M27 32l-4-20 13 9 14-15 14 15 13-9-4 20z', '#ffd23f'),
    shape('M24 36q0-26 26-26q26 0 26 26z', '#ffd23f') +
      `<rect x="17" y="33" width="66" height="8" rx="4" fill="#f5b700" stroke="${INK}" stroke-width="3.5"/>`,
    `<path d="M17 56q-2-44 33-44q35 0 33 44" fill="none" stroke="${INK}" stroke-width="5" stroke-linecap="round"/>` +
      `<rect x="8" y="48" width="13" height="24" rx="6" fill="#57606f" stroke="${INK}" stroke-width="3"/>` +
      `<rect x="79" y="48" width="13" height="24" rx="6" fill="#57606f" stroke="${INK}" stroke-width="3"/>`,
    line('M50 23v-12') + ball(50, 8, 5, '#ff4757'),
    ball(38, 52, 11, 'rgba(255,255,255,.4)') + ball(62, 52, 11, 'rgba(255,255,255,.4)') +
      line('M27 50l-9-4') + line('M73 50l9-4'),
    shape('M50 24l-15-9v18z', '#ff8cc6') + shape('M50 24l15-9v18z', '#ff8cc6') + ball(50, 24, 4.5, '#ff4f9a'),
    shape('M50 2L70 32H30z', '#6c5ce7') +
      `<ellipse cx="50" cy="32" rx="31" ry="6.5" fill="#5946d2" stroke="${INK}" stroke-width="3.5"/>`,
    line('M50 23v-10') + shape('M50 14q-12-2-13-11q12 0 13 11z', '#2ed573') +
      shape('M50 14q12-2 13-11q-12 0-13 11z', '#2ed573'),
  ],
};
// Ready-made characters: cartoon takes on famous artists and historical figures,
// plus original anime-style heroes. Each is [name, drawing].
const DARK = '#1e1e2a';
const eyes = (y = 54) => dot(38, y) + dot(62, y);
const brows = (y = 44) => line(`M30 ${y}q7-4 14 0`) + line(`M56 ${y}q7-4 14 0`);
const frown = (y = 44) => line(`M30 ${y}l13 4`) + line(`M70 ${y}l-13 4`);
const blush = tint(26, 68, 5.5, '#ff8fa3') + tint(74, 68, 5.5, '#ff8fa3');
const smile = line('M41 72q9 7 18 0');
const hair = (fill, hairline = 'Q72 33 50 33Q28 33 14 54') => shape(`M14 54Q9 15 50 15Q91 15 86 54${hairline}z`, fill);
const animeEyes = c => [37, 63].map(x =>
  `<ellipse cx="${x}" cy="56" rx="7.5" ry="9.5" fill="#fff" stroke="${INK}" stroke-width="3"/>` +
  `<ellipse cx="${x}" cy="58" rx="5" ry="6.5" fill="${c}"/><circle cx="${x}" cy="59" r="2.8" fill="${INK}"/>` +
  `<circle cx="${x + 2.2}" cy="54" r="2.2" fill="#fff"/>`).join('');

const CHARACTERS = [
  ['Van Gogh',
    head('#f6cfa6') + eyes(52) + both(shape('M16 43Q13 52 16 61L23 58Q21 50 23 43z', '#e8772e')) +
    shape('M16 60Q20 97 50 97Q80 97 84 60Q74 70 62 66Q50 62 38 66Q26 70 16 60z', '#e8772e') +
    line('M43 77q7 4 14 0') + box(7, 49, 10, 15, 4, '#fff') +
    oval(50, 31, 41, 8, '#f1c84b') + shape('M28 30Q26 6 50 6Q74 6 72 30Q50 36 28 30z', '#f1c84b') +
    thin('M28 25Q50 31 72 25')],
  ['Frida',
    head('#e2b184') + shape('M14 56Q9 15 50 15Q91 15 86 56Q78 36 50 30Q22 36 14 56z', DARK) +
    ball(31, 17, 7.5, '#ff4f9a') + ball(69, 17, 7.5, '#ffd23f') + ball(50, 12, 8.5, '#e5484d') +
    line('M31 46Q40 40 50 45Q60 40 69 46') + eyes(55) + blush +
    shape('M43 73q7-5 14 0q-7 7-14 0z', '#d63447') + both(ball(14, 71, 4, '#ffd23f'))],
  ['Da Vinci',
    shape('M13 48Q4 78 14 100H86Q96 78 87 48Q84 18 50 18Q16 18 13 48z', '#dcdce4') +
    head('#f0c9a0') + eyes(52) + frown(42) +
    shape('M22 64Q22 99 50 100Q78 99 78 64Q64 72 50 68Q36 72 22 64z', '#f4f4f8') +
    line('M44 79q6 3 12 0') + shape('M17 40Q14 10 50 10Q86 10 83 40Q66 31 50 31Q34 31 17 40z', '#7a3b2e')],
  ['Dalí',
    head('#f3cda6') + hair(DARK) +
    ball(41, 52, 6, '#fff') + dot(41, 52, 3) + ball(59, 52, 6, '#fff') + dot(59, 52, 3) +
    thin('M34 41q7-5 13 0') + thin('M53 41q7-5 13 0') +
    line('M50 69Q35 73 24 49') + line('M50 69Q65 73 76 49') + line('M45 81h10')],
  ['Picasso',
    head('#f1c7a0') + '<path d="M50 25A33 33 0 0 1 50 91z" fill="#7fb2e5"/>' +
    line('M50 25V42L41 63H51') + thin('M51 63V91') +
    ball(35, 50, 7, '#fff') + dot(36, 51, 3.5) + ball(67, 57, 9, '#fff') + dot(65, 58, 4.5) +
    line('M38 77L52 75L64 81')],
  ['Mozart',
    both(ball(15, 60, 8, '#f4f4f8') + ball(14, 74, 7, '#f4f4f8')) + head('#fbdcc0') +
    hair('#f4f4f8', 'Q76 36 62 38Q56 28 50 38Q44 28 38 38Q24 36 14 54') + eyes() + blush + smile],
  ['Einstein',
    shape('M13 62L3 50L13 44L4 31L17 29L13 14L28 20L32 5L43 15L50 3L57 15L68 5L72 20L87 14L83 29L96 31L87 44L97 50L87 62z', '#f1f1f5') +
    head('#f3cfae') + brows(45) + eyes(55) + shape('M45 73v7a5 5 0 0 0 10 0v-7z', '#ff7a90') +
    shape('M33 71Q41 62 50 68Q59 62 67 71Q58 78 50 73Q42 78 33 71z', '#f1f1f5')],
  ['Tesla',
    head('#f3cda6') + hair(DARK, 'Q78 38 50 26Q22 38 14 54') + brows() + eyes() +
    shape('M38 70Q44 65 50 69Q56 65 62 70Q56 73 50 71Q44 73 38 70z', DARK) + line('M44 79h12') +
    both(shape('M8 18h8l-4 9h7L7 42l3-11H4z', '#ffd23f'))],
  ['Marie Curie',
    ball(50, 13, 11, '#8b7d70') + head('#fbdcc0') + hair('#8b7d70') + eyes() + smile +
    tint(9, 71, 14, '#b6ff9c') + box(4, 58, 10, 26, 5, '#7dff6a')],
  ['Cleopatra',
    shape('M9 94L12 42Q12 13 50 13Q88 13 88 42L91 94z', DARK) + head('#d9a066') +
    shape('M16 47Q16 19 50 19Q84 19 84 47z', DARK) + box(14, 27, 72, 7, 3, '#ffd23f') + ball(50, 30, 5, '#1dd1a1') +
    eyes(58) + thin('M44 55L26 52') + thin('M56 55L74 52') + shape('M44 75q6-4 12 0q-6 6-12 0z', '#d63447')],
  ['Napoleon',
    head('#f6cfa6') + frown(46) + eyes(57) + line('M42 77q8-5 16 0') +
    shape('M3 38Q18 4 50 10Q82 4 97 38Q74 28 50 33Q26 28 3 38z', '#22263f') +
    '<path d="M10 32Q28 22 50 27Q72 22 90 32" fill="none" stroke="#ffd23f" stroke-width="3" stroke-linecap="round"/>' +
    ball(50, 18, 5.5, '#e5484d')],
  ['Shakespeare',
    shape('M15 42Q3 68 13 95H87Q97 68 85 42Q72 26 50 26Q28 26 15 42z', '#5a3b24') + head('#f6cfa6') +
    brows(43) + eyes(53) + ball(14, 72, 3.5, '#ffd23f') +
    ball(24, 90, 6, '#fff') + ball(76, 90, 6, '#fff') + ball(36, 95, 6, '#fff') + ball(64, 95, 6, '#fff') +
    ball(50, 97, 6, '#fff') + shape('M44 79L50 91L56 79z', '#5a3b24') +
    shape('M36 70Q43 64 50 68Q57 64 64 70Q57 74 50 72Q43 74 36 70z', '#5a3b24')],
  ['Lincoln',
    head('#e9c29c') + shape('M16 62Q20 98 50 98Q80 98 84 62Q76 83 50 83Q24 83 16 62z', '#3b2a20') +
    brows(45) + eyes(55) + line('M43 73q7 3 14 0') +
    box(28, 0, 44, 27, 3, '#22263f') + '<rect x="30" y="17" width="40" height="6" fill="#e5484d"/>' +
    box(15, 24, 70, 8, 4, '#22263f')],
  ['Ninja Kid',
    head('#ffd9b3') + animeEyes('#3d7bff') + line('M40 73q10 8 20 0') +
    shape('M12 50L8 28L21 33L22 12L35 23L43 4L53 21L65 6L69 25L84 14L81 33L93 30L88 50L79 42L71 49L62 41L52 49L42 41L33 49L23 42z', '#2b3a8c') +
    box(13, 32, 74, 10, 3, '#e5484d') + box(37, 30, 26, 14, 3, '#c8d6e5') + thin('M45 37h10')],
  ['Magical Girl',
    both(shape('M17 38Q-4 58 7 97Q15 84 24 72z', '#ff8cc6')) + both(ball(17, 22, 10, '#ff8cc6')) +
    head('#ffe0c7') + animeEyes('#a55eea') + blush + line('M44 75q6 5 12 0') +
    shape('M14 54Q9 15 50 15Q91 15 86 54Q79 42 70 46Q62 34 50 45Q40 34 31 46Q22 42 14 54z', '#ff8cc6') +
    shape('M41 22L50 10L59 22Q50 27 41 22z', '#ffd23f')],
  ['Sky Pirate',
    head('#e8b98d') + animeEyes('#8d5524') + thin('M17 40L86 62') +
    `<ellipse cx="63" cy="56" rx="10" ry="10.5" fill="${INK}"/>` + line('M38 73q12 9 24 0') +
    '<circle cx="15" cy="71" r="5" fill="none" stroke="#f5b700" stroke-width="3"/>' +
    shape('M85 40L99 33L97 50z', '#e5484d') +
    shape('M14 48Q10 15 50 15Q90 15 86 48Q68 37 50 37Q32 37 14 48z', '#e5484d') +
    '<g fill="#fff"><circle cx="30" cy="28" r="3"/><circle cx="50" cy="24" r="3"/><circle cx="70" cy="28" r="3"/></g>'],
  ['Mecha Pilot',
    head('#ffd9b3') + animeEyes('#1dd1a1') + line('M43 78h14') + line('M88 31l7-15') +
    shape('M9 64Q5 12 50 12Q95 12 91 64L80 64Q82 40 50 40Q18 40 20 64z', '#f4f4f8') +
    shape('M43 12.5h14v27.5h-14z', '#e5484d') + box(19, 44, 62, 23, 9, 'rgba(72,219,251,.4)') +
    both(ball(10, 64, 6.5, '#e5484d'))],
  ['Neko',
    both(shape('M19 36L15 5L42 22z', '#b79cff') + shape('M22 29L21 14L33 22z', '#ff8cc6')) +
    head('#ffe0c7') + animeEyes('#2ed573') + blush + line('M42 74q4 5 8 0q4 5 8 0') +
    shape('M14 54Q9 16 50 16Q91 16 86 54Q80 40 70 46Q64 36 56 46Q50 36 44 46Q36 36 30 46Q20 40 14 54z', '#b79cff')],
  ['Power Hero',
    head('#ffd9b3') + animeEyes('#1dd1a1') + line('M28 43l15 6') + line('M72 43l-15 6') + line('M41 76q10 5 19-3') +
    shape('M14 52L5 27L20 33L17 3L34 22L42-5L52 20L65-3L68 24L87 5L82 34L96 28L86 52Q70 37 50 39Q30 37 14 52z', '#ffd23f')],
  ['Ronin',
    ball(50, 11, 8, DARK) + head('#f1c7a0') + hair(DARK, 'Q74 34 50 30Q26 34 14 54') +
    frown(45) + line('M32 56h12') + line('M56 56h12') + thin('M61 40L68 67') +
    line('M43 77h14') + thin('M57 77L75 83')],
  ['Star Witch',
    shape('M13 46Q4 74 14 97H86Q96 74 87 46z', '#1dd1a1') + head('#ffe0c7') + animeEyes('#e056fd') + blush + smile +
    shape('M14 54Q9 20 50 20Q91 20 86 54Q76 40 62 46Q50 38 38 46Q24 40 14 54z', '#1dd1a1') +
    shape('M50-4L72 30H28z', '#6c5ce7') + oval(50, 31, 38, 7, '#5946d2') + ball(50, 17, 4, '#ffd23f')],
];

// Weapons are harmless party props. `held` is drawn in the avatar's hand, `shot` flies to the target.
const WEAPONS = [
  { name: 'No weapon' },
  { name: 'Ray blaster', speed: 1.3, react: 'shake', bits: ['#ff4757', '#ffd23f'],
    held: shape('M4 12H29L38 17V24H21L18 38H8L11 24H4z', '#48dbfb') + thin('M25 12V24') + ball(38, 20.5, 3.5, '#ff4757'),
    shot: '<rect x="5" y="15" width="30" height="10" rx="5" fill="#ff4757" stroke="#fff" stroke-width="2.5"/>' },
  { name: 'Bow & arrow', speed: 1.4, react: 'shake', bits: ['#e5484d', '#c98a4b'],
    held: stick('M13 3Q38 22 13 41', '#c98a4b') + thin('M13 3V41') + thin('M7 22H34') + shape('M33 16L43 22L33 28z', '#e5484d'),
    shot: thin('M5 20H30') + thin('M5 20l-4-5M5 20l-4 5M10 20l-4-5M10 20l-4 5') + shape('M28 13L39 20L28 27z', '#e5484d') },
  { name: 'Water gun', speed: 1, react: 'shake', bits: ['#48dbfb', '#d6f4ff'], splat: '#7ddcfb',
    held: shape('M3 17H24V11H33V17H40V24H22L19 38H9L12 24H3z', '#2ed573') + box(11, 4, 10, 13, 3, '#ff9f43'),
    shot: shape('M32 20Q24 31 13 27Q4 21 12 14Q23 9 32 20z', '#48dbfb') + ball(36, 13, 3, '#48dbfb') + ball(37, 27, 2.5, '#48dbfb') },
  { name: 'Cream pie', speed: .6, arc: true, spin: true, react: 'squash', bits: ['#fffdf5', '#e0ac69'], splat: '#fffdf5',
    held: oval(22, 30, 19, 8, '#e0ac69') + shape('M6 28Q4 15 13 17Q16 7 24 14Q33 9 33 18Q41 18 38 28Q22 35 6 28z', '#fffdf5') +
      ball(23, 10, 4, '#e5484d'),
    shot: ball(20, 20, 15, '#e0ac69') + ball(20, 20, 10.5, '#fffdf5') + ball(20, 20, 3, '#e5484d') },
  { name: 'Snowballs', speed: .7, arc: true, react: 'shake', bits: ['#fff', '#d6ecff'], splat: '#eef8ff',
    held: ball(15, 31, 10, '#fff') + ball(31, 30, 8, '#fff') + ball(23, 17, 8, '#fff'),
    shot: ball(20, 20, 12, '#fff') + thin('M13 17q3-5 8-5') },
  { name: 'Boxing glove', speed: 1.1, react: 'squash', bits: ['#ffd23f', '#fff'],
    held: thin('M5 41L12 36L5 31L13 27') +
      shape('M13 11Q13 3 25 3Q40 3 40 16Q40 28 27 28H15Q10 28 10 22Q4 20 6 15Q8 11 13 11z', '#e5484d') + thin('M15 21H27'),
    shot: box(2, 12, 8, 16, 2, '#fff') + shape('M9 11H23Q37 10 37 20Q37 30 23 29H9z', '#e5484d') + thin('M15 11q6 5 12 0') },
  { name: 'Lightning wand', speed: 2, react: 'zap', bits: ['#ffd23f', '#fff'],
    held: stick('M6 41L24 17', '#a9774a') + shape('M22 1H33L28 10H37L22 26L26 14H19z', '#ffd23f'),
    shot: shape('M2 23L17 9L16 18L38 15L22 31L24 22z', '#ffd23f') },
  { name: 'Paint brush', speed: .7, arc: true, react: 'shake', bits: ['#e056fd', '#48dbfb', '#ffd23f', '#2ed573'], splat: '#e056fd',
    held: stick('M6 41L22 21', '#a9774a') + shape('M19 20L26 27Q40 21 41 5Q28 6 19 20z', '#e056fd'),
    shot: shape('M31 20Q31 30 20 31Q8 32 8 21Q7 9 19 9Q31 9 31 20z', '#e056fd') + ball(36, 12, 3, '#e056fd') },
  { name: 'Banana', speed: .65, arc: true, spin: true, react: 'spin', bits: ['#ffd23f', '#fff3b0'],
    held: shape('M5 12Q9 37 36 35Q41 34 39 29Q20 28 12 10Q7 6 5 12z', '#ffd23f') + thin('M10 9l-3-4'),
    shot: shape('M6 10Q8 33 32 32Q37 31 35 27Q18 26 12 8Q7 5 6 10z', '#ffd23f') },
  { name: 'Katana', speed: 1.7, react: 'shake', bits: ['#fff', '#cfe8ff'],
    held: stick('M13 33L38 5', '#e8eef7', 3) + stick('M5 41L12 34', '#e5484d', 4) + thin('M8 29L17 37'),
    shot: `<path d="M12 3Q38 20 12 37Q25 20 12 3z" fill="#cfe8ff" stroke="${INK}" stroke-width="2.5" stroke-linejoin="round"/>` },
];

const PARTS = ['char', 'color', 'eyes', 'mouth', 'acc', 'weapon'];
const PART_LABELS = { char: 'Character', color: 'Colour', eyes: 'Eyes', mouth: 'Mouth', acc: 'Extra', weapon: 'Weapon' };
const partCount = part => part === 'char' ? CHARACTERS.length + 1   // 0 is the build-your-own face
  : part === 'weapon' ? WEAPONS.length : AVATAR[part].length;
const partOf = (avatar, part) => Math.abs((avatar && avatar[part]) | 0) % partCount(part);
const weaponOf = avatar => WEAPONS[partOf(avatar, 'weapon')];

function avatarSVG(avatar) {
  const char = partOf(avatar, 'char');
  const face = char ? CHARACTERS[char - 1][1]
    : head(AVATAR.color[partOf(avatar, 'color')]) + ['eyes', 'mouth', 'acc'].map(p => AVATAR[p][partOf(avatar, p)]).join('');
  const held = weaponOf(avatar).held;
  return '<svg viewBox="0 0 100 100" aria-hidden="true">' + face +
    (held ? `<g transform="translate(68 60) scale(.88)"><g class="wpn">${held}</g></g>` : '') + '</svg>';
}

function avatarNode(avatar, cls) {
  const node = el('div', 'avatar' + (cls ? ' ' + cls : ''));
  node.innerHTML = avatarSVG(avatar);  // built only from the fixed parts above
  return node;
}

const randomIndex = n => Math.floor(Math.random() * n);

function randomAvatar() {
  const avatar = {};
  for (const part of PARTS) avatar[part] = randomIndex(partCount(part));
  if (Math.random() < .5) avatar.char = 0;                 // half the time, a build-your-own face
  avatar.weapon = 1 + randomIndex(WEAPONS.length - 1);     // always armed
  return avatar;
}

// ─────────────────────────── Profile ───────────────────────────

const NAME_A = ['Sketchy', 'Wobbly', 'Speedy', 'Sneaky', 'Jolly', 'Dizzy', 'Fuzzy', 'Mighty', 'Sleepy', 'Zappy'];
const NAME_B = ['Panda', 'Diode', 'Otter', 'Robot', 'Wafer', 'Pixel', 'Llama', 'Gecko', 'Chip', 'Volt'];
const fallbackName = NAME_A[Math.floor(Math.random() * NAME_A.length)] + ' ' +
  NAME_B[Math.floor(Math.random() * NAME_B.length)];

function loadProfile() {
  try {
    const saved = JSON.parse(localStorage.getItem('sc_profile'));
    if (saved && typeof saved.name === 'string' && saved.avatar) {
      // Profiles saved before weapons existed get one handed to them.
      if (!('weapon' in saved.avatar)) saved.avatar.weapon = 1 + randomIndex(WEAPONS.length - 1);
      return saved;
    }
  } catch (e) { /* first visit or storage disabled */ }
  return { name: '', avatar: randomAvatar() };
}

const profile = loadProfile();
const currentName = () => profile.name.trim() || fallbackName;
let profileTimer = null;

function profileChanged() {
  $('#avatarPreview').innerHTML = avatarSVG(profile.avatar);
  const char = partOf(profile.avatar, 'char');
  for (const row of $('#avatarRows').children) {
    const part = row.dataset.part;
    const off = char > 0 && part in AVATAR;   // a ready-made character has its own face
    row.classList.toggle('off', off);
    row.firstChild.disabled = row.lastChild.disabled = off;
    row.children[1].textContent = part === 'char' ? (char ? CHARACTERS[char - 1][0] : 'Build your own')
      : part === 'weapon' ? weaponOf(profile.avatar).name : PART_LABELS[part];
  }
  try { localStorage.setItem('sc_profile', JSON.stringify(profile)); } catch (e) { /* ignore */ }
  clearTimeout(profileTimer);
  if (S) profileTimer = setTimeout(() => send({ t: 'profile', name: currentName(), avatar: profile.avatar }), 250);
}

function setupProfile() {
  const rows = $('#avatarRows');
  for (const part of PARTS) {
    const row = el('div', 'avatarRow');
    row.dataset.part = part;
    const step = dir => () => {
      const n = partCount(part);
      profile.avatar[part] = (partOf(profile.avatar, part) + dir + n) % n;
      profileChanged();
    };
    const prev = el('button', 'arrow', '‹');
    const next = el('button', 'arrow', '›');
    prev.type = next.type = 'button';
    prev.setAttribute('aria-label', 'Previous ' + PART_LABELS[part]);
    next.setAttribute('aria-label', 'Next ' + PART_LABELS[part]);
    prev.onclick = step(-1);
    next.onclick = step(1);
    row.append(prev, el('span', null, PART_LABELS[part]), next);
    rows.append(row);
  }
  $('#randomAvatar').onclick = () => { profile.avatar = randomAvatar(); profileChanged(); };
  const nameInput = $('#nameInput');
  nameInput.value = profile.name;
  nameInput.placeholder = fallbackName;
  nameInput.oninput = () => { profile.name = nameInput.value; profileChanged(); };
  profileChanged();

  // The same editor is reused inside a dialog while in the lobby.
  const dialog = $('#profileDialog');
  $('#editProfileBtn').onclick = () => {
    $('#profileDialogSlot').append($('#profile'));
    dialog.showModal();
  };
  $('#profileDone').onclick = () => dialog.close();
  dialog.onclose = () => $('#profileHomeSlot').append($('#profile'));
}

// ─────────────────────────── Connection ───────────────────────────

let ws = null;
let S = null;            // latest room state from the server
let session = null;      // { room, token } - lets this tab reclaim its seat
let reconnectTimer = null;

function loadSession() {
  try { return JSON.parse(sessionStorage.getItem('sc_session')); } catch (e) { return null; }
}

function send(msg) {
  if (ws && ws.readyState === 1) ws.send(JSON.stringify(msg));
}

function connect(room) {
  clearTimeout(reconnectTimer);
  if (ws) { ws.onclose = ws.onmessage = null; ws.close(); }
  const sock = ws = new WebSocket(WS_URL);
  sock.onopen = () => send({
    t: 'join',
    room,
    name: currentName(),
    avatar: profile.avatar,
    token: session && session.room === room ? session.token : null,
  });
  sock.onmessage = ev => {
    const msg = JSON.parse(ev.data);
    const fn = handlers[msg.t];
    if (fn) fn(msg);
  };
  sock.onclose = () => {
    if (ws !== sock) return;
    ws = null;
    if (session) {
      $('#banner').hidden = false;
      reconnectTimer = setTimeout(() => connect(session.room), 1500);
    } else {
      homeError('Could not reach the game server. Is it still running?');
    }
  };
}

function leaveLocal() {
  clearTimeout(reconnectTimer);
  session = null;
  S = null;
  try { sessionStorage.removeItem('sc_session'); } catch (e) { /* ignore */ }
  if (ws) { ws.onclose = ws.onmessage = null; ws.close(); ws = null; }
  history.replaceState(null, '', location.pathname);
  $('#banner').hidden = true;
  $('#joinLinkBtn').hidden = true;
  if ($('#profileDialog').open) $('#profileDialog').close();
  resetCanvas();
  clearRoom();
  show('home');
}

const handlers = {
  joined(m) {
    if (!session || session.room !== m.room) {
      $('#chatLog').replaceChildren();
      clearRoom();
    }
    session = { room: m.room, token: m.token };
    try { sessionStorage.setItem('sc_session', JSON.stringify(session)); } catch (e) { /* ignore */ }
    history.replaceState(null, '', '?room=' + m.room);
    $('#banner').hidden = true;
    homeError('');
  },
  state(m) {
    S = m;
    deadline = performance.now() + m.timeLeft;
    render();
  },
  error(m) {
    if (m.code) {   // the join itself was refused
      leaveLocal();
      homeError(m.msg);
    } else {
      toast(m.msg);
    }
  },
  chat: addChat,
  draw(m) {
    const last = strokes[strokes.length - 1];
    if (last && last.id === m.id) {
      const from = last.p.length;
      for (const v of m.p) last.p.push(v);
      paint(last, from);
    } else {
      const op = { id: m.id, c: m.c, w: m.w, p: m.p };
      strokes.push(op);
      paint(op, 0);
    }
  },
  fill(m) {
    strokes.push({ k: 'f', x: m.x, y: m.y, c: m.c });
    floodFill(m.x, m.y, m.c);
  },
  strokes(m) {
    strokes = m.strokes;
    redraw();
  },
  clear() {
    resetCanvas();
  },
  hit: fire,
};

// ─────────────────────────── Screens ───────────────────────────

function show(name) {
  if ($('#' + name).hidden) {   // weapon effects in flight don't follow us to another screen
    for (const node of document.querySelectorAll('.shot, .bit, .splat')) node.remove();
  }
  for (const id of ['home', 'lobby', 'game']) $('#' + id).hidden = id !== name;
}

function homeError(text) {
  $('#homeError').textContent = text;
  $('#homeError').hidden = !text;
}

let toastTimer = null;
function toast(text) {
  const node = $('#toast');
  node.textContent = text;
  node.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { node.hidden = true; }, 2600);
}

const me = () => S.players.find(p => p.id === S.you);
const playerById = id => S.players.find(p => p.id === id);
const amHost = () => S.hostId === S.you;
const amDrawer = () => S.drawerId === S.you;

let turnKey = '';

function render() {
  const key = S.phase + ':' + S.round + ':' + S.drawerId;
  if (key !== turnKey) {   // a new phase or turn: drop any half-finished stroke
    turnKey = key;
    current = null;
    pending = [];
  }
  if (S.phase === 'lobby') {
    show('lobby');
    renderLobby();
  } else {
    show('game');
    renderGame();
  }
}

function playerItem(p) {
  const li = el('li', 'player');
  li.dataset.id = p.id;
  if (p.id === S.you) li.classList.add('me');
  else li.onclick = () => useWeapon(p.id);
  if (!p.online) li.classList.add('offline');
  li.append(avatarNode(p.avatar));
  const info = el('div', 'info');
  info.append(el('div', 'name', p.name + (p.id === S.you ? ' (you)' : '')));
  li.append(info);
  li.info = info;
  return li;
}

const seats = new Map();   // player id -> their spot in the lobby room
const MAX_SEATS = 12;

function clearRoom() {
  seats.clear();
  $('#lobbyPlayers').replaceChildren();
}

// The lobby "room": everyone who has joined stands on the floor with their avatar.
// Seats are updated in place so the idle animation doesn't restart on every change.
function renderRoom() {
  const floor = $('#lobbyPlayers');
  const present = new Set(S.players.map(p => p.id));
  for (const [id, seat] of seats) {
    if (!present.has(id)) { seat.remove(); seats.delete(id); }
  }
  for (const node of floor.querySelectorAll('.seat.empty')) node.remove();

  S.players.forEach((p, i) => {
    let seat = seats.get(p.id);
    if (!seat) {
      seat = el('li', 'seat enter');
      seat.append(el('div', 'avatar'), el('div', 'shadow'), el('div', 'tag'), el('div', 'role'));
      seat.addEventListener('animationend', () => seat.classList.remove('enter'), { once: true });
      seat.onclick = () => seat.classList.contains('me') ? $('#editProfileBtn').click() : useWeapon(p.id);
      seats.set(p.id, seat);
    }
    const [avatar, , tag, role] = seat.children;
    const look = JSON.stringify(p.avatar);
    if (seat.dataset.look !== look) {
      seat.dataset.look = look;
      avatar.innerHTML = avatarSVG(p.avatar);
    }
    const isMe = p.id === S.you, isHost = p.id === S.hostId;
    seat.style.setProperty('--i', i);
    seat.classList.toggle('me', isMe);
    seat.classList.toggle('host', isHost);
    seat.classList.toggle('offline', !p.online);
    seat.title = isMe ? 'Click to edit your avatar and name' : `Click to use your weapon on ${p.name}`;
    tag.textContent = p.name + (isMe ? ' (you)' : '');
    role.textContent = !p.online ? 'Reconnecting…' : isHost ? 'Host' : 'Ready';
    if (floor.children[i] !== seat) floor.insertBefore(seat, floor.children[i] || null);
  });

  // A few open spots show there is room for more people.
  const n = S.players.length;
  const open = n < 4 ? 4 - n : n < MAX_SEATS ? 1 : 0;
  for (let k = 0; k < open; k++) {
    const seat = el('li', 'seat empty');
    seat.append(el('div', 'avatar', '?'), el('div', 'shadow'), el('div', 'tag', 'Open seat'));
    floor.append(seat);
  }

  $('#playerCount').textContent = n === 1 ? '1 player in the room' : `${n} players in the room`;
  $('#boardNote').textContent = n < 2 ? 'Invite a friend to get started'
    : amHost() ? 'Press Start when everyone is in'
    : n >= MAX_SEATS ? 'The room is full' : 'Waiting for the host to start';
}

// ─────────────────────────── Weapons ───────────────────────────

const REACTIONS = {
  shake: [0, -7, 6, -4, 3, 0].map(x => ({ transform: `translateX(${x}px)` })),
  squash: ['1, 1', '1.25, .7', '.9, 1.12', '1, 1'].map(s => ({ transform: `scale(${s})` })),
  spin: [{ transform: 'rotate(0)' }, { transform: 'rotate(360deg)' }],
  zap: [['none', 0], ['invert(1)', -5], ['brightness(1.8)', 5], ['invert(1)', -3], ['none', 0]]
    .map(([filter, x]) => ({ filter, transform: `translateX(${x}px)` })),
};
const fx = cls => {   // a short-lived effect drawn over the page
  const node = el('div', cls);
  document.body.append(node);
  return node;
};
const centre = node => {
  const r = node.getBoundingClientRect();
  return [r.left + r.width / 2, r.top + r.height / 2];
};
let lastUse = 0;

function useWeapon(id) {
  const target = S && playerById(id);
  if (!target || !target.online || id === S.you) return;
  if (!partOf(me().avatar, 'weapon')) return toast('You have no weapon. Pick one when you edit your avatar.');
  if (performance.now() - lastUse < 700) return;
  lastUse = performance.now();
  send({ t: 'hit', to: id });
}

function avatarOnScreen(id) {
  if (S.phase === 'lobby') return seats.has(id) ? seats.get(id).firstChild : null;
  const item = [...$('#gamePlayers').children].find(li => li.dataset.id === id);
  return item ? item.querySelector('.avatar') : null;
}

// Someone used their weapon: it kicks, the shot flies across, and the target reacts.
function fire(m) {
  const weapon = WEAPONS[m.w];
  const from = S && avatarOnScreen(m.from), to = S && avatarOnScreen(m.to);
  if (!weapon || !weapon.shot || !from || !to || document.hidden) return;
  if (REDUCED_MOTION) return void to.firstChild.animate([{ opacity: 1 }, { opacity: .3 }, { opacity: 1 }], 500);

  const held = from.querySelector('.wpn');
  if (held) held.animate([0, -24, 6, 0].map(deg => ({ transform: `rotate(${deg}deg)` })), 320);
  const [x0, y0] = centre(held || from), [x1, y1] = centre(to);
  const dist = Math.hypot(x1 - x0, y1 - y0);
  const k = Math.min(1, to.getBoundingClientRect().width / 76);   // smaller effects for the small in-game avatars
  const angle = Math.atan2(y1 - y0, x1 - x0);
  const lift = weapon.arc ? 30 * k + dist * .3 : 0;
  const turn = weapon.arc ? '' : ` rotate(${angle}rad)` + (Math.abs(angle) > Math.PI / 2 ? ' scaleY(-1)' : '');
  const frames = [];
  for (let i = 0; i <= 10; i++) {
    const t = i / 10;
    const x = x0 + (x1 - x0) * t, y = y0 + (y1 - y0) * t - lift * 4 * t * (1 - t);
    frames.push({ transform: `translate(${x}px, ${y}px)` + (weapon.spin ? ` rotate(${t * 720}deg)` : turn) + ` scale(${k})` });
  }
  const shot = fx('shot');
  shot.innerHTML = `<svg viewBox="0 0 40 40">${weapon.shot}</svg>`;
  const flight = shot.animate(frames, { duration: Math.min(900, Math.max(220, dist / weapon.speed)), fill: 'forwards' });
  flight.onfinish = flight.oncancel = () => {
    shot.remove();
    impact(m.to, weapon, x1, y1, k);
  };
}

function impact(id, weapon, x, y, k) {
  const to = S && avatarOnScreen(id);   // looked up again: the list may have been redrawn meanwhile
  if (to) to.firstChild.animate(REACTIONS[weapon.react], weapon.react === 'spin' ? 700 : 480);
  if (weapon.splat) {
    const splat = fx('splat');
    splat.style.background = weapon.splat;
    splat.animate([
      { transform: `translate(${x}px, ${y}px) scale(${.2 * k})`, opacity: .95 },
      { transform: `translate(${x}px, ${y}px) scale(${1.1 * k})`, opacity: .95, offset: .15 },
      { transform: `translate(${x}px, ${y + 4 * k}px) scale(${k})`, opacity: .9, offset: .6 },
      { transform: `translate(${x}px, ${y + 22 * k}px) scale(${.9 * k}, ${1.2 * k})`, opacity: 0 },
    ], { duration: 1100, fill: 'forwards' }).onfinish = () => splat.remove();
  }
  for (let i = 0; i < 10; i++) {
    const bit = fx('bit');
    bit.style.background = weapon.bits[i % weapon.bits.length];
    const a = Math.random() * Math.PI * 2, d = (20 + Math.random() * 34) * k;
    bit.animate([
      { transform: `translate(${x}px, ${y}px) scale(${k})`, opacity: 1 },
      { transform: `translate(${x + Math.cos(a) * d}px, ${y + Math.sin(a) * d + 12 * k}px) scale(${.3 * k})`, opacity: 0 },
    ], { duration: 420 + Math.random() * 280, easing: 'cubic-bezier(.2, .7, .3, 1)', fill: 'forwards' }).onfinish = () => bit.remove();
  }
}

function renderLobby() {
  $('#roomCode').textContent = S.room;
  $('#inviteLink').value = location.origin + '/?room=' + S.room;

  renderRoom();

  const host = amHost();
  for (const select of document.querySelectorAll('#settings select')) {
    select.value = String(S.settings[select.dataset.k]);
    select.disabled = !host;
  }
  const online = S.players.filter(p => p.online).length;
  $('#startBtn').hidden = !host;
  $('#startBtn').disabled = online < 2;
  const hostPlayer = playerById(S.hostId);
  $('#lobbyMsg').textContent = host
    ? (online < 2 ? 'Waiting for at least one more player to join…' : '')
    : `Waiting for ${hostPlayer ? hostPlayer.name : 'the host'} to start the game…`;
}

function renderGame() {
  const phase = S.phase;
  const drawing = phase === 'drawing';
  const drawer = playerById(S.drawerId);
  const drawerName = drawer ? drawer.name : 'Someone';
  const self = me();

  $('#roundLabel').textContent = phase === 'gameOver' ? '' : `Round ${S.round} of ${S.settings.rounds}`;

  // Word / status line
  const label = $('#wordLabel'), word = $('#word');
  word.replaceChildren();
  word.classList.toggle('plain', !drawing && phase !== 'turnEnd');
  if (drawing) {
    label.textContent = amDrawer() ? 'Draw this' : self.guessed ? 'You got it!' : 'Guess this';
    renderWord(word, S.hint, !amDrawer() && !self.guessed);
  } else if (phase === 'choosing') {
    label.textContent = '';
    word.textContent = amDrawer() ? 'Choose a word' : `${drawerName} is choosing…`;
  } else if (phase === 'turnEnd') {
    label.textContent = 'The word was';
    renderWord(word, S.result.word, false);
  } else {
    label.textContent = '';
    word.textContent = 'Game over';
  }

  // Players, ranked by score
  const ranked = [...S.players].sort((a, b) => b.score - a.score);
  const list = $('#gamePlayers');
  list.replaceChildren();
  for (const p of S.players) {
    const li = playerItem(p);
    const rank = ranked.findIndex(q => q.score === p.score) + 1;
    li.prepend(el('div', 'rank', '#' + rank));
    li.info.append(el('div', 'sub', p.score + ' pts'));
    if (p.guessed) li.classList.add('guessed');
    if (p.id === S.drawerId && phase !== 'gameOver') {
      li.classList.add('drawer');
      li.append(el('div', 'badge', 'drawing'));
    }
    list.append(li);
  }

  // Drawing tools and chat box
  $('#tools').hidden = !(drawing && amDrawer());
  $('#canvas').classList.toggle('drawable', drawing && amDrawer());
  const input = $('#chatInput');
  input.disabled = drawing && amDrawer();
  input.placeholder = !drawing ? 'Chat with everyone…'
    : amDrawer() ? "You're drawing!"
    : self.guessed ? 'Chat with others who guessed it…'
    : 'Type your guess here…';

  renderOverlay(drawerName);
  tick();
}

function renderWord(node, text, showLengths) {
  for (const ch of text) {
    if (ch === ' ') node.append(el('span', 'gap'));
    else node.append(el('span', ch === '_' ? 'blank' : 'letter', ch === '_' ? '' : ch));
  }
  if (showLengths) {
    const lengths = text.split(' ').map(w => w.length).join(' + ');
    node.append(el('span', 'lengths', lengths));
  }
}

function renderOverlay(drawerName) {
  const overlay = $('#overlay');
  overlay.replaceChildren();
  overlay.hidden = S.phase === 'drawing';
  const box = el('div', 'overlayBox');
  overlay.append(box);

  if (S.phase === 'choosing') {
    if (amDrawer()) {
      box.append(el('h2', null, 'Your turn! Pick a word to draw'));
      const row = el('div', 'choices');
      (S.choices || []).forEach((word, i) => {
        const btn = el('button', 'btn choice', word);
        btn.type = 'button';
        btn.onclick = () => send({ t: 'pick', i });
        row.append(btn);
      });
      box.append(row);
    } else {
      const drawer = playerById(S.drawerId);
      if (drawer) box.append(avatarNode(drawer.avatar, 'large'));
      box.append(el('h2', null, `${drawerName} is choosing a word…`));
    }
  } else if (S.phase === 'turnEnd') {
    const r = S.result;
    const title = r.reason === 'all' ? 'Everyone guessed it!'
      : r.reason === 'left' ? 'The drawer left' : "Time's up!";
    box.append(el('h2', null, title));
    const reveal = el('p', 'reveal', 'The word was ');
    reveal.append(el('b', null, r.word));
    box.append(reveal);
    const gains = el('ul', 'gains');
    const sorted = [...S.players].sort((a, b) => (r.gains[b.id] || 0) - (r.gains[a.id] || 0));
    for (const p of sorted) {
      const gain = r.gains[p.id] || 0;
      const li = el('li', gain ? 'plus' : 'zero');
      li.append(el('span', null, p.name), el('b', null, gain ? '+' + gain : '0'));
      gains.append(li);
    }
    box.append(gains);
  } else if (S.phase === 'gameOver') {
    box.append(el('h2', null, 'Game over!'));
    const ranked = [...S.players].sort((a, b) => b.score - a.score);
    const board = el('ol', 'leaderboard');
    ranked.forEach((p, i) => {
      const place = ranked.findIndex(q => q.score === p.score) + 1;
      const li = el('li', place === 1 ? 'winner' : '');
      li.append(el('span', 'place', String(place)), avatarNode(p.avatar),
        el('span', 'name', p.name), el('b', null, p.score + ' pts'));
      board.append(li);
    });
    box.append(board);
    if (amHost()) {
      const btn = el('button', 'btn primary big', 'Back to lobby');
      btn.type = 'button';
      btn.onclick = () => send({ t: 'again' });
      box.append(btn);
    } else {
      const host = playerById(S.hostId);
      box.append(el('p', 'muted', `Waiting for ${host ? host.name : 'the host'} to start a new game…`));
    }
  }
}

// ─────────────────────────── Timer ───────────────────────────

let deadline = 0;

function tick() {
  if (!S) return;
  const timed = S.phase === 'choosing' || S.phase === 'drawing';
  const left = timed ? Math.max(0, deadline - performance.now()) : 0;
  const timer = $('#timer');
  timer.textContent = timed ? Math.ceil(left / 1000) : '';
  timer.classList.toggle('idle', !timed);
  timer.classList.toggle('urgent', S.phase === 'drawing' && left <= 10000);
  $('#timebarFill').style.width = (timed && S.timeTotal ? left / S.timeTotal * 100 : 0) + '%';
}
setInterval(tick, 200);

// ─────────────────────────── Chat ───────────────────────────

function addChat(m) {
  const log = $('#chatLog');
  const atBottom = log.scrollHeight - log.scrollTop - log.clientHeight < 60;
  const row = el('div', 'msg ' + (m.kind || ''));
  if (m.name) row.append(el('b', null, m.name + ': '));
  row.append(document.createTextNode(m.text));
  log.append(row);
  while (log.childElementCount > 200) log.firstElementChild.remove();
  if (atBottom) log.scrollTop = log.scrollHeight;
}

// ─────────────────────────── Canvas ───────────────────────────

const canvas = $('#canvas');
const ctx = canvas.getContext('2d', { willReadFrequently: true });
const COLORS = ['#000000', '#636e72', '#b2bec3', '#ffffff', '#d63031', '#ff7675', '#e17055',
                '#fdcb6e', '#ffeaa7', '#00b894', '#55efc4', '#0984e3', '#74b9ff', '#273c9e',
                '#6c5ce7', '#a29bfe', '#e84393', '#fd79a8', '#8d5524', '#e0ac69'];
const SIZES = [4, 10, 20, 36];

let strokes = [];       // everything drawn this turn, in order
let current = null;     // stroke being drawn right now by this player
let pending = [];       // points of `current` not yet sent to the server
let strokeSeq = Math.floor(Math.random() * 1e9);
let activePointer = null;
let tool = 'pen', color = COLORS[0], size = SIZES[1];

function resetCanvas() {
  strokes = [];
  current = null;
  pending = [];
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, W, H);
}

function redraw() {
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, W, H);
  for (const op of strokes) {
    if (op.k === 'f') floodFill(op.x, op.y, op.c);
    else paint(op, 0);
  }
}

// Draw a stroke's points starting at index `from` (0 = the whole stroke).
function paint(op, from) {
  const p = op.p;
  ctx.strokeStyle = ctx.fillStyle = op.c;
  ctx.lineWidth = op.w;
  ctx.lineCap = ctx.lineJoin = 'round';
  if (from < 2) {
    ctx.beginPath();
    ctx.arc(p[0], p[1], op.w / 2, 0, Math.PI * 2);
    ctx.fill();
    from = 2;
  }
  if (p.length <= from) return;
  ctx.beginPath();
  ctx.moveTo(p[from - 2], p[from - 1]);
  for (let i = from; i < p.length; i += 2) ctx.lineTo(p[i], p[i + 1]);
  ctx.stroke();
}

function floodFill(x, y, hex) {
  if (x < 0 || y < 0 || x >= W || y >= H) return;
  const image = ctx.getImageData(0, 0, W, H);
  const d = image.data;
  const fr = parseInt(hex.slice(1, 3), 16), fg = parseInt(hex.slice(3, 5), 16), fb = parseInt(hex.slice(5, 7), 16);
  const start = y * W + x;
  const tr = d[start * 4], tg = d[start * 4 + 1], tb = d[start * 4 + 2];
  if (tr === fr && tg === fg && tb === fb) return;

  // Tolerance lets the fill run into the soft anti-aliased edge of strokes.
  const seen = new Uint8Array(W * H);
  const ok = q => {
    if (seen[q]) return false;
    const i = q * 4;
    return Math.abs(d[i] - tr) + Math.abs(d[i + 1] - tg) + Math.abs(d[i + 2] - tb) <= 96;
  };
  const stack = [start];
  while (stack.length) {
    const q0 = stack.pop();
    if (!ok(q0)) continue;
    const rowStart = Math.floor(q0 / W) * W;
    let left = q0, right = q0;
    while (left > rowStart && ok(left - 1)) left--;
    while (right < rowStart + W - 1 && ok(right + 1)) right++;
    for (let q = left; q <= right; q++) {
      seen[q] = 1;
      const i = q * 4;
      d[i] = fr; d[i + 1] = fg; d[i + 2] = fb; d[i + 3] = 255;
      if (q >= W && ok(q - W)) stack.push(q - W);
      if (q < W * H - W && ok(q + W)) stack.push(q + W);
    }
  }
  ctx.putImageData(image, 0, 0);
}

const canDraw = () => S && S.phase === 'drawing' && amDrawer();

function canvasPoint(e) {
  const rect = canvas.getBoundingClientRect();
  return [
    Math.round((e.clientX - rect.left) / rect.width * W),
    Math.round((e.clientY - rect.top) / rect.height * H),
  ];
}

function flush() {
  if (!current || !pending.length) return;
  for (let i = 0; i < pending.length; i += 400) {
    send({ t: 'draw', id: current.id, c: current.c, w: current.w, p: pending.slice(i, i + 400) });
  }
  pending = [];
}
setInterval(flush, 45);

function addPoint(e) {
  const [x, y] = canvasPoint(e);
  const p = current.p;
  if (p[p.length - 2] === x && p[p.length - 1] === y) return;
  p.push(x, y);
  pending.push(x, y);
  paint(current, p.length - 2);
}

canvas.addEventListener('pointerdown', e => {
  if (!canDraw() || activePointer !== null || (e.pointerType === 'mouse' && e.button !== 0)) return;
  e.preventDefault();
  const [x, y] = canvasPoint(e);
  if (tool === 'fill') {
    if (x < 0 || y < 0 || x >= W || y >= H) return;
    strokes.push({ k: 'f', x, y, c: color });
    floodFill(x, y, color);
    send({ t: 'fill', x, y, c: color });
    return;
  }
  activePointer = e.pointerId;
  canvas.setPointerCapture(e.pointerId);
  const erasing = tool === 'eraser';
  current = { id: ++strokeSeq, c: erasing ? '#ffffff' : color, w: erasing ? size * 2 : size, p: [x, y] };
  strokes.push(current);
  pending = [x, y];
  paint(current, 0);
});

canvas.addEventListener('pointermove', e => {
  if (!current || e.pointerId !== activePointer) return;
  e.preventDefault();
  const events = e.getCoalescedEvents ? e.getCoalescedEvents() : [];
  if (events.length) events.forEach(addPoint); else addPoint(e);
});

function endStroke(e) {
  if (e.pointerId !== activePointer) return;
  activePointer = null;
  flush();
  current = null;
}
canvas.addEventListener('pointerup', endStroke);
canvas.addEventListener('pointercancel', endStroke);

function setupTools() {
  const colors = $('#colors');
  for (const c of COLORS) {
    const btn = el('button', 'swatch');
    btn.type = 'button';
    btn.style.background = c;
    btn.dataset.color = c;
    btn.setAttribute('aria-label', 'Colour ' + c);
    btn.onclick = () => {
      color = c;
      if (tool === 'eraser') tool = 'pen';
      refreshTools();
    };
    colors.append(btn);
  }
  const sizes = $('#sizes');
  for (const s of SIZES) {
    const btn = el('button', 'sizeBtn');
    btn.type = 'button';
    btn.dataset.size = s;
    btn.setAttribute('aria-label', 'Brush size ' + s);
    const blob = el('span');
    blob.style.width = blob.style.height = Math.max(4, s * 0.6) + 'px';
    btn.append(blob);
    btn.onclick = () => { size = s; refreshTools(); };
    sizes.append(btn);
  }
  for (const btn of document.querySelectorAll('.tool[data-tool]')) {
    btn.onclick = () => { tool = btn.dataset.tool; refreshTools(); };
  }
  $('#undoBtn').onclick = () => {
    if (!canDraw() || !strokes.length) return;
    flush();
    current = null;
    strokes.pop();
    redraw();
    send({ t: 'undo' });
  };
  $('#clearBtn').onclick = () => {
    if (!canDraw()) return;
    resetCanvas();
    send({ t: 'clear' });
  };
  refreshTools();
}

function refreshTools() {
  for (const btn of document.querySelectorAll('.swatch')) {
    btn.classList.toggle('on', btn.dataset.color === color && tool !== 'eraser');
  }
  for (const btn of document.querySelectorAll('.sizeBtn')) {
    btn.classList.toggle('on', Number(btn.dataset.size) === size);
  }
  for (const btn of document.querySelectorAll('.tool[data-tool]')) {
    btn.classList.toggle('on', btn.dataset.tool === tool);
  }
}

// ─────────────────────────── Wiring ───────────────────────────

function copyText(text) {
  if (navigator.clipboard && window.isSecureContext) return navigator.clipboard.writeText(text);
  // Clipboard API needs https; fall back for plain http on a local network.
  const input = $('#inviteLink');
  input.focus();
  input.select();
  const ok = document.execCommand('copy');
  input.blur();
  return ok ? Promise.resolve() : Promise.reject(new Error('copy failed'));
}

function setupUI() {
  const urlRoom = (new URLSearchParams(location.search).get('room') || '').toUpperCase().slice(0, 4);
  const codeInput = $('#codeInput');

  $('#createBtn').onclick = () => { homeError(''); connect(null); };
  $('#joinForm').onsubmit = e => {
    e.preventDefault();
    const code = codeInput.value.trim().toUpperCase();
    if (code.length !== 4) return homeError('Room codes are 4 letters long.');
    homeError('');
    connect(code);
  };
  codeInput.oninput = () => { codeInput.value = codeInput.value.toUpperCase().replace(/[^A-Z]/g, ''); };

  if (urlRoom) {
    const btn = $('#joinLinkBtn');
    btn.textContent = 'Join room ' + urlRoom;
    btn.hidden = false;
    btn.onclick = () => { homeError(''); connect(urlRoom); };
    $('#createBtn').classList.remove('primary');
    codeInput.value = urlRoom;
  }

  for (const btn of document.querySelectorAll('.leaveBtn')) {
    btn.onclick = () => {
      if (S && S.phase !== 'lobby' && S.phase !== 'gameOver' && !confirm('Leave the game?')) return;
      send({ t: 'leave' });
      leaveLocal();
    };
  }

  $('#copyBtn').onclick = () => {
    copyText($('#inviteLink').value).then(
      () => toast('Invite link copied!'),
      () => toast('Could not copy. Select the link and copy it manually.'));
  };
  $('#inviteLink').onfocus = e => e.target.select();

  for (const select of document.querySelectorAll('#settings select')) {
    select.onchange = () => {
      const value = 'num' in select.dataset ? Number(select.value) : select.value;
      send({ t: 'settings', settings: { [select.dataset.k]: value } });
    };
  }
  $('#startBtn').onclick = () => send({ t: 'start' });

  $('#chatForm').onsubmit = e => {
    e.preventDefault();
    const input = $('#chatInput');
    const text = input.value.trim();
    if (text) send({ t: 'chat', text });
    input.value = '';
  };

  // Phones drop the connection while the tab sleeps; come back quickly on wake.
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden && session && (!ws || ws.readyState > 1)) connect(session.room);
  });

  // Reloading the page inside a room puts you straight back in your seat.
  const saved = loadSession();
  if (saved && saved.room && saved.room === urlRoom) {
    session = saved;
    connect(saved.room);
  }
}

setupProfile();
setupTools();
resetCanvas();
setupUI();
})();
