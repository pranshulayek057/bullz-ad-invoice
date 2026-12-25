// The lettering of the Bullz Ad logo, drawn as lines, so that it is sharp at every size and takes the colour of the text.
// Each letter: width, path. Height is 100, and the line is 14 thick.
const L = {
  B: [170, 'M7 7H142Q160 7 160 25V34Q160 50 144 50Q163 50 163 67V75Q163 93 145 93H7ZM7 50H144'], U: [170, 'M7 0V72Q7 93 28 93H142Q163 93 163 72V0'], L: [146, 'M7 0V72Q7 93 28 93H146'], Z: [172, 'M4 7H160L12 93H168'], A: [170, 'M7 100V28Q7 7 28 7H142Q163 7 163 28V100M7 62H163'], D: [170, 'M7 7H128Q163 14 163 46V54Q163 86 128 93H7Z'],
  T: [150, 'M0 7H150M75 7V100'], R: [170, 'M7 100V7H144Q163 7 163 26V38Q163 57 144 57H7M112 57L163 100'], G: [170, 'M163 7H28Q7 7 7 28V72Q7 93 28 93H163V50H92'], E: [156, 'M156 7H28Q7 7 7 28V72Q7 93 28 93H156M7 50H146'], N: [170, 'M7 100V7H16L154 93H163V0'], O: [170, 'M28 7H142Q163 7 163 28V72Q163 93 142 93H28Q7 93 7 72V28Q7 7 28 7Z'], M: [190, 'M7 100V7H16L95 72L174 7H183V100'], I: [14, 'M7 0V100'], '.': [16, 'M1 93H15']
};
export const word = (text, cls = '') => {
  let x = 0, d = ''; for (const c of text) { if (c === ' ') { x += 96; continue; } const [w, p] = L[c]; d += `<path transform="translate(${x})" d="${p}"/>`; x += w + 19; }
  return `<svg class="wd ${cls}" viewBox="0 0 ${x - 19} 100" fill="none" stroke="currentColor" stroke-width="14" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
};
