// Festival looks: dates, greetings and drawings. The moving full-page layer is in scene.js.
import { h, raw } from './ui.js';
import { ls } from './store.js';
import { today } from './core.js';
export const FEST = {
  sankranti: ['Makar Sankranti', 'Happy Makar Sankranti'], saraswati: ['Saraswati Puja', 'Happy Saraswati Puja'], shivaratri: ['Maha Shivaratri', 'Happy Maha Shivaratri'], holi: ['Holi', 'Happy Holi'], ramnavami: ['Ram Navami', 'Happy Ram Navami'], rathyatra: ['Rath Yatra', 'Happy Rath Yatra'], rakhi: ['Raksha Bandhan', 'Happy Raksha Bandhan'],
  janmashtami: ['Janmashtami', 'Happy Janmashtami'], ganesh: ['Ganesh Chaturthi', 'Happy Ganesh Chaturthi'], vishwakarma: ['Vishwakarma Puja', 'Happy Vishwakarma Puja'], durga: ['Durga Puja and Dussehra', 'Happy Durga Puja'], diwali: ['Diwali', 'Happy Diwali'], chhath: ['Chhath Puja', 'Happy Chhath Puja']
};
// First and last day of each look, for India. Some festivals are kept on two different days in different regions, so both are covered. Add later years in an update.
const FIXED = [['01-14', '01-15', 'sankranti'], ['09-16', '09-17', 'vishwakarma']];
const DAYS = [['2027-02-11', '2027-02-11', 'saraswati'], ['2027-03-06', '2027-03-06', 'shivaratri'], ['2027-03-21', '2027-03-23', 'holi'], ['2027-04-15', '2027-04-15', 'ramnavami'], ['2027-07-05', '2027-07-05', 'rathyatra'], ['2027-08-17', '2027-08-17', 'rakhi'], ['2027-08-24', '2027-08-25', 'janmashtami'], ['2027-09-04', '2027-09-05', 'ganesh'], ['2027-10-05', '2027-10-10', 'durga'], ['2027-10-28', '2027-10-30', 'diwali'], ['2027-11-04', '2027-11-05', 'chhath'],
  ['2028-01-31', '2028-02-01', 'saraswati'], ['2028-02-23', '2028-02-23', 'shivaratri'], ['2028-03-10', '2028-03-12', 'holi'], ['2028-04-03', '2028-04-04', 'ramnavami'], ['2028-06-24', '2028-06-24', 'rathyatra'], ['2028-08-05', '2028-08-05', 'rakhi'], ['2028-08-13', '2028-08-14', 'janmashtami'], ['2028-08-23', '2028-08-24', 'ganesh'], ['2028-09-24', '2028-09-28', 'durga'], ['2028-10-16', '2028-10-18', 'diwali'], ['2028-10-23', '2028-10-24', 'chhath']];
export const festival = (d = today()) => { const m = d.slice(5); return FIXED.find(x => m >= x[0] && m <= x[1])?.[2] || DAYS.find(x => d >= x[0] && d <= x[1])?.[2] || ''; };
export const nextFest = (d = today()) => { const y = +d.slice(0, 4), a = [...DAYS, ...[y, y + 1].flatMap(n => FIXED.map(x => [`${n}-${x[0]}`, `${n}-${x[1]}`, x[2]]))].filter(x => x[0] > d).sort((a, b) => a[0].localeCompare(b[0])); return a[0]; };
export const greeting = d => { const f = festival(d); return f ? FEST[f][1] : ''; };
// The person's choice for this device: automatic by date, off, or one look all the time.
export const festPick = () => { const v = ls.get('fest'); return v === 'off' || FEST[v] ? v : ls.get('festive') === false && v == null ? 'off' : 'auto'; };
export const festNow = () => { const p = festPick(); return p === 'off' ? '' : p === 'auto' ? festival() : p; };

// Small drawings on a 64 x 64 square, used in the strip and in the moving layer.
const rep = (n, f) => Array.from({ length: n }, (_, i) => f(i)).join('');
const flower = (n, rx, ry, d, c1, c2, mid, r) => rep(n, k => `<ellipse cx="32" cy="${32 - d}" rx="${rx}" ry="${ry}" fill="${k % 2 ? c1 : c2}" transform="rotate(${k * 360 / n} 32 32)"/>`) + `<circle cx="32" cy="32" r="${r}" fill="${mid}"/>`;
const kite = (a, b) => `<path d="M32 3 57 27 32 52 7 27z" fill="${a}"/><path d="M32 3 57 27H7z" fill="${b}"/><path d="M32 3V52M7 27Q32 11 57 27" stroke="#fff" stroke-width="1.4" fill="none" opacity=".8"/><path d="M32 52q7 5 0 11" stroke="${a}" stroke-width="2.4" fill="none"/>`;
const gear = c => `<g fill="${c}">${rep(8, k => `<rect x="27" y="3" width="10" height="14" rx="2" transform="rotate(${k * 45} 32 32)"/>`)}<path fill-rule="evenodd" d="M32 11a21 21 0 1 0 .01 0zM32 23a9 9 0 1 1-.01 0z"/></g>`;
export const SP = {
  petal: c => `<path d="M32 5C52 19 52 45 32 59 12 45 12 19 32 5z" fill="${c}"/><path d="M32 14V52" stroke="#fff" stroke-width="1.6" opacity=".45"/>`,
  leaf: c => `<path d="M32 4C56 18 54 46 32 58 10 46 8 18 32 4z" fill="${c}"/><path d="M32 10V63M32 26l11-7M32 26l-11-7M32 38l12-7M32 38l-12-7" stroke="#0b3322" stroke-width="1.8" fill="none" opacity=".55"/>`,
  star: c => `<path d="M32 4l7 20 21 1-17 13 6 21-17-12-17 12 6-21L4 25l21-1z" fill="${c}"/>`,
  cloud: c => `<path d="M14 46a11 11 0 0 1 2-22 15 15 0 0 1 28-3 13 13 0 0 1 6 25z" fill="${c}"/>`,
  kite1: () => kite('#e0457b', '#ffc21a'), kite2: () => kite('#1f7be0', '#ffffff'), kite3: () => kite('#ff7a1a', '#2fb27a'), kite4: () => kite('#7a5cff', '#ff9ad0'),
  marigold: () => flower(14, 6, 13, 17, '#ff9d1a', '#ffb52e', '#ffcf5a', 13) + flower(10, 4.5, 8, 9, '#ffc23a', '#ff9d1a', '#d9741a', 5),
  palash: () => `<path d="M12 46C14 18 34 6 54 8 50 30 40 50 12 46z" fill="#ff5a1f"/><path d="M12 46C24 34 38 20 54 8" stroke="#ffb08a" stroke-width="2" fill="none"/>`,
  bel: () => `<path d="M32 3C46 13 45 30 32 38 19 30 18 13 32 3z" fill="#2f9e57"/><path d="M31 37C27 22 14 17 3 22 5 36 18 44 31 37z" fill="#3cb469"/><path d="M33 37C37 22 50 17 61 22 59 36 46 44 33 37z" fill="#278a4a"/><path d="M32 10V60M32 37 10 26M32 37 54 26" stroke="#0f4f28" stroke-width="1.8" fill="none"/>`,
  trishul: () => `<g fill="none" stroke="#d9a441" stroke-width="4.6" stroke-linecap="round"><path d="M32 62V14M14 13C14 34 22 38 32 38S50 34 50 13"/></g><path d="M32 1l5 14H27zM14 3l4.6 12H9.4zM50 3l4.6 12h-9.2z" fill="#f0c264"/><path d="M22 44h20L36 50l6 6H22l6-6z" fill="#c2342f"/>`,
  moon: () => `<path d="M40 6a27 27 0 1 0 17 42A23 23 0 0 1 40 6z" fill="#f4ecc8"/>`,
  lotus: () => `<g>${[-64, 64, -38, 38, 0].map((a, i) => `<path d="M32 54C20 40 22 20 32 8 42 20 44 40 32 54z" fill="${['#f48fb1', '#f48fb1', '#f06a9b', '#f06a9b', '#ff9dc0'][i]}" transform="rotate(${a} 32 54)"/>`).join('')}</g>`,
  flag: () => `<path d="M13 4V62" stroke="#8a5a34" stroke-width="3.6" stroke-linecap="round"/><path d="M15 7Q36 5 58 14 40 18 52 29 32 24 15 34z" fill="#ff8a1f"/><circle cx="29" cy="18" r="5" fill="#ffd97a"/>`,
  bow: () => `<path d="M18 5C52 14 52 50 18 59" fill="none" stroke="#b5702a" stroke-width="5" stroke-linecap="round"/><path d="M18 5V59" stroke="#f0d9a8" stroke-width="1.6"/><path d="M6 32H54" stroke="#8a5a34" stroke-width="3"/><path d="M62 32 50 26v12z" fill="#ffc23a"/><path d="M4 26l9 6-9 6z" fill="#ff7a1a"/>`,
  wheel: () => `<circle cx="32" cy="32" r="27" fill="none" stroke="#c2342f" stroke-width="7"/><circle cx="32" cy="32" r="27" fill="none" stroke="#ffd34d" stroke-width="1.8" stroke-dasharray="3 5"/>${rep(8, k => `<path d="M32 28V8" stroke="${k % 2 ? '#ffb52e' : '#e2592f'}" stroke-width="4" transform="rotate(${k * 45} 32 32)"/>`)}<circle cx="32" cy="32" r="8" fill="#ffd34d"/><circle cx="32" cy="32" r="3.4" fill="#c2342f"/>`,
  rath: () => `<path d="M32 1 50 25H14z" fill="#e2392f"/><path d="M25 10h14l5 7H20z" fill="#ffc21a"/><path d="M14 25h36v19H14z" fill="#ffc21a"/><path d="M19 25h5v19h-5zM40 25h5v19h-5z" fill="#1f8a5a"/><path d="M27 29h10v15H27z" fill="#7a2230"/><path d="M8 44h48v5H8z" fill="#8a3d18"/><g fill="#c2342f" stroke="#ffd34d" stroke-width="2"><circle cx="18" cy="55" r="7"/><circle cx="46" cy="55" r="7"/></g>`,
  rakhi: () => `<path d="M0 32Q14 26 24 32M64 32Q50 38 40 32" stroke="#e2394a" stroke-width="3" fill="none"/>` + flower(12, 4.6, 9, 12, '#e2394a', '#ffb52e', '#1f8a8a', 9) + `<circle cx="32" cy="32" r="5" fill="#ffd97a"/><circle cx="32" cy="32" r="2" fill="#e2394a"/>`,
  feather: () => `<path d="M32 62Q30 44 32 30" stroke="#7a9a3a" stroke-width="2.4" fill="none"/><path d="M32 2C52 10 52 40 32 48 12 40 12 10 32 2z" fill="#2f9e6a"/><path d="M32 8C46 14 46 35 32 41 18 35 18 14 32 8z" fill="#c9a23a"/><ellipse cx="32" cy="26" rx="10" ry="12" fill="#1f9ab0"/><ellipse cx="32" cy="28" rx="6" ry="7.4" fill="#1b2a7a"/>`,
  pot: () => `<path d="M20 14h24l-3 8c17 6 17 36-9 38C6 58 6 28 23 22z" fill="#c4622d"/><path d="M12 38q20 9 40 0" stroke="#ffd97a" stroke-width="3" fill="none"/><path d="M17 13q15-13 30 0-6 6-15 4t-15-4z" fill="#fffaf0"/>`,
  modak: () => `<path d="M32 4C36 18 56 28 54 44 52 58 12 58 10 44 8 28 28 18 32 4z" fill="#ffd98f" stroke="#c98a3a" stroke-width="1.6"/><path d="M32 6V54M32 8Q17 28 20 53M32 8Q47 28 44 53" stroke="#d9b27a" stroke-width="2" fill="none"/>`,
  hibiscus: () => flower(5, 11, 16, 15, '#e0303a', '#ee4650', '#8a1420', 6) + `<path d="M32 32 48 12" stroke="#ffc23a" stroke-width="3" stroke-linecap="round"/><circle cx="49" cy="11" r="3.6" fill="#ffd97a"/>`,
  gear1: () => gear('#8fa3b8'), gear2: () => gear('#e8963a'),
  shiuli: () => rep(6, k => `<path d="M32 30C24 20 27 7 35 3 41 12 39 23 32 30z" fill="#fffdf6" stroke="#e4ddcc" stroke-width=".8" transform="rotate(${k * 60} 32 32)"/>`) + `<circle cx="32" cy="32" r="6" fill="#ff7a2a"/>`,
  kash: () => `<path d="M30 63Q30 40 38 22" stroke="#8aa05c" stroke-width="2.4" fill="none"/><path d="M30 44C22 26 32 8 48 2 52 18 48 34 30 44z" fill="#fdf8ec"/><path d="M31 42Q36 22 47 5M27 30l12-6M30 38l14-9" stroke="#ddd3b8" stroke-width="1.3" fill="none"/>`,
  diya: () => `<path d="M32 6C41 18 41 28 32 32 23 28 23 18 32 6z" fill="#ffc21a"/><path d="M32 15c4 7 4 11 0 14-4-3-4-7 0-14z" fill="#fff3c4"/><path d="M4 34Q32 44 60 34 54 58 32 58T4 34z" fill="#c4622d"/><path d="M4 34Q32 44 60 34 32 27 4 34z" fill="#8a3d18"/><path d="M14 46q18 8 36 0" stroke="#ffd97a" stroke-width="2.4" stroke-dasharray="2 5" stroke-linecap="round" fill="none"/>`,
  lantern: () => `<path d="M16 8Q32 0 48 8L54 46Q32 54 10 46z" fill="#ffb23a"/><path d="M27 6Q32 3 37 6L40 48H24z" fill="#ffd97a"/><path d="M22 50q10 4 20 0l-2 6H24z" fill="#a8481a"/><path d="M32 46c4 5 3 8 0 10-3-2-4-5 0-10z" fill="#fff3c4"/>`,
  sun: () => `<g fill="#ffb52e">${rep(12, k => `<path d="M32 0l4 13h-8z" transform="rotate(${k * 30} 32 32)"/>`)}</g><circle cx="32" cy="32" r="17" fill="#ff8a1f"/><circle cx="32" cy="32" r="12" fill="#ffc23a"/>`,
  soop: () => `<path d="M6 22 58 14 52 48Q32 58 10 48z" fill="#d9a35a"/><path d="M6 22 58 14M9 32 56 25M10 41 54 36" stroke="#9a6a2a" stroke-width="2"/><circle cx="25" cy="30" r="7" fill="#ff7a1a"/><circle cx="38" cy="31" r="7" fill="#ffc21a"/><circle cx="31" cy="41" r="6" fill="#e0303a"/>`,
  veena: () => `<path d="M14 50 52 8" stroke="#8a4a1a" stroke-width="5" stroke-linecap="round"/><circle cx="16" cy="48" r="12" fill="#c8661a"/><circle cx="16" cy="48" r="5" fill="#ffd97a"/><circle cx="50" cy="12" r="8" fill="#d9833a"/><path d="M18 45 51 9M21 48 53 12" stroke="#fff3c4" stroke-width="1"/>`,
  book: () => `<path d="M2 14Q18 6 32 15 46 6 62 14V52Q46 44 32 53 18 44 2 52z" fill="#fffdf6" stroke="#b98a2a" stroke-width="2.4"/><path d="M32 15V53M9 23q9-4 17 0M9 31q9-4 17 0M38 23q9-4 17 0M38 31q9-4 17 0" stroke="#c9a85a" stroke-width="2" fill="none"/>`,
  splash: c => `<g fill="${c}"><circle cx="32" cy="32" r="17"/><circle cx="50" cy="20" r="7"/><circle cx="15" cy="17" r="6"/><circle cx="13" cy="46" r="7"/><circle cx="46" cy="50" r="8"/><circle cx="59" cy="37" r="3.6"/><circle cx="31" cy="6" r="4"/><circle cx="29" cy="59" r="3.6"/></g>`
};
// The strip at the top of every page: [drawing, centre x, centre y, size, movement]
const L = (list, x0, x1, y0, y1, s, move) => list.map((k, i) => [k, x0 + (x1 - x0) * i / Math.max(1, list.length - 1), i % 2 ? y1 : y0, s, move]);
const STRIP = {
  sankranti: [...L(['kite1', 'kite2', 'kite3', 'kite4', 'kite1', 'kite3', 'kite2'], 60, 740, 34, 62, 56, 'sway')], saraswati: [...L(Array(8).fill('marigold'), 40, 560, 30, 68, 42, 'spin'), ['veena', 640, 50, 80, 'sway'], ['book', 740, 52, 74, 'bob']],
  shivaratri: [...L(Array(8).fill('bel'), 40, 560, 32, 66, 44, 'sway'), ['trishul', 660, 50, 88, 'bob'], ['moon', 748, 38, 50, 'bob']], holi: [...L(['#ff4f8b', '#ffc21a', '#2fc28b', '#7a5cff', '#ff7a1a', '#1fa8ff', '#ff4f8b', '#ffc21a', '#2fc28b', '#7a5cff'].map(c => 'splash:' + c), 40, 760, 30, 66, 74, 'pop')],
  ramnavami: [...L(['flag', 'lotus', 'flag', 'lotus', 'flag', 'lotus', 'flag'], 50, 590, 46, 56, 62, 'sway'), ['bow', 710, 50, 92, 'bob']], rathyatra: [...L(Array(7).fill('marigold'), 40, 500, 30, 68, 40, 'spin'), ['wheel', 580, 52, 76, 'spin'], ['rath', 700, 48, 98, 'bob']],
  rakhi: [...L(Array(9).fill('rakhi'), 50, 750, 34, 62, 62, 'bob')], janmashtami: [...L(['feather', 'pot', 'feather', 'feather', 'pot', 'feather', 'feather', 'pot', 'feather'], 46, 750, 42, 56, 68, 'sway')],
  ganesh: [...L(['hibiscus', 'modak', 'hibiscus', 'modak', 'hibiscus', 'modak', 'hibiscus', 'modak', 'hibiscus'], 46, 750, 38, 60, 56, 'bob')], vishwakarma: [...L(['gear1', 'gear2', 'gear1', 'gear2', 'gear1'], 50, 480, 36, 62, 72, 'spin'), ...L(['kite1', 'kite3', 'kite2'], 570, 750, 34, 60, 56, 'sway')],
  durga: [...L(Array(10).fill('kash'), 30, 420, 58, 46, 84, 'sway'), ...L(Array(5).fill('shiuli'), 480, 640, 32, 66, 40, 'spin'), ['lotus', 726, 54, 82, 'bob']], diwali: [...L(Array(9).fill('diya'), 45, 755, 60, 44, 58, 'bob')], chhath: [['sun', 700, 44, 104, 'spin'], ...L(['diya', 'soop', 'diya', 'soop', 'diya', 'soop', 'diya'], 50, 600, 56, 48, 60, 'bob')]
};
const art = k => { const [n, c] = k.split(':'); return SP[n](c); };
export const banner = (k = festNow()) => k ? h`<div class="fest f-${k}" role="img" aria-label="${FEST[k][1]}">${raw(`<svg viewBox="0 0 800 100" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${STRIP[k].map(([n, x, y, s, m], i) => `<g class="m-${m}" style="transform-origin:${x.toFixed(0)}px ${y}px;animation-delay:-${(i * .7).toFixed(1)}s"><svg x="${(x - s / 2).toFixed(1)}" y="${y - s / 2}" width="${s}" height="${s}" viewBox="0 0 64 64">${art(n)}</svg></g>`).join('')}</svg>`)}<b>${FEST[k][1]}</b></div>` : '';
