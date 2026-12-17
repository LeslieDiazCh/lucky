// Fotos de perfil: animales dibujados en un lienzo de 64 x 64. El apodo solo elige el dibujo, nunca entra en él.
const T = '#3A3660', ROSA = '#F9A8C4', BLANCO = '#FFFFFF';

const c = (x: number, y: number, r: number, f: string) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${f}"/>`;
const e = (x: number, y: number, a: number, b: number, f: string, g = 0) => `<ellipse cx="${x}" cy="${y}" rx="${a}" ry="${b}" fill="${f}"${g ? ` transform="rotate(${g} ${x} ${y})"` : ''}/>`;
const p = (d: string, f: string) => `<path d="${d}" fill="${f}"/>`;
const l = (d: string, s = T, w = 1.6) => `<path d="${d}" fill="none" stroke="${s}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
/** Repite una pieza en espejo. */
const par = (x: string) => `${x}<g transform="matrix(-1 0 0 1 64 0)">${x}</g>`;

const ojos = (y = 35, x = 24.5, r = 2.7) => par(c(x, y, r, T)) + c(x + .9, y - 1, r * .36, BLANCO) + c(64 - x + .9, y - 1, r * .36, BLANCO);
const mejillas = (y = 41, x = 19.5) => `<g opacity=".65">${par(e(x, y, 3.2, 2, ROSA))}</g>`;
const boca = (y = 42.500) => l(`M28.5 ${y}q1.700 2.600 3.500 0q1.800 2.600 3.500 0`);
const nariz = (y = 39.500, a = 2.700, f = T) => e(32, y, a, a * .72, f);
const cuerpo = (f: string) => e(32, 66, 20, 15, f);
const cabeza = (f: string, a = 18, b = 16, y = 36) => e(32, y, a, b, f);
const redondas = (f: string, d: string, x = 18, y = 23, r = 6.5) => par(c(x, y, r, f) + c(x, y, r * .55, d));
const puntas = (f: string, d: string) => par(p('M15 33L14.500 13.500Q15 11.500 17 12.700L31 23Z', f) + p('M18 27L17.800 17.500L25 22.500Z', d));
const lados = (f: string, d: string) => par(e(12.5, 29, 7, 4, f, 22) + e(12.500, 29, 4, 2, d, 22));
const pico = (f: string, y = 38) => p(`M27 ${y}Q32 ${y - 3.500} 37 ${y}Q35 ${y + 6.500} 32 ${y + 7.500}Q29 ${y + 6.500} 27 ${y}Z`, f);
const bigotes = (s = '#8D86AE') => par(l('M18 40L11 38.500M18 43L11.500 44', s, 1.1));
const hocico = (f: string, a = 8.5, b = 6.500, y = 42) => e(32, y, a, b, f);

const DIBUJOS: Record<string, string> = {
  panda: cuerpo('#4A4672') + redondas('#4A4672', '#4A4672') + cabeza('#FFFFFF', 18.500, 16.500) + par(e(24, 35.500, 5, 6, '#4A4672', 24)) + par(c(24.700, 35, 2.500, BLANCO) + c(24.900, 35.200, 1.700, T)) + mejillas(43, 19) + nariz(40.500) + boca(43),
  koala: cuerpo('#A9B2CE') + redondas('#A9B2CE', '#F6C4D6', 14, 27, 9.500) + cabeza('#B9C1DA') + ojos() + mejillas() + e(32, 39.500, 3.800, 5.200, T) + l('M29 46.500q3 2.400 6 0'),
  bunny: cuerpo('#EFEAFB') + par(e(23.500, 15.500, 5.200, 13, '#EFEAFB', -8) + e(23.700, 16.500, 2.600, 9, ROSA, -8)) + cabeza('#F8F5FF') + ojos() + mejillas() + nariz(40, 2.200, '#F07BA5') + boca(42.300),
  dolphin: p('M28 22Q31 8 43 9Q37 14 38 22Z', '#6FA8EC') + cuerpo('#7DB4F2') + cabeza('#7DB4F2', 18.500, 17) + e(32, 47, 12.500, 8, '#E4F1FF') + ojos(34, 22.500) + mejillas(40, 18) + l('M24 44Q32 50 40 44'),
  fox: cuerpo('#F2A27C') + puntas('#F2A27C', '#FCE3DA') + cabeza('#F5AC87', 18.500, 15.500) + par(p('M14 37Q20 51 32 50Q32 41 25 40Q17 41 14 37Z', '#FFF6F2')) + ojos(34.500) + nariz(42.500) + l('M29.500 46q2.500 2 5 0'),
  tiger: cuerpo('#F7B983') + redondas('#F7B983', '#FDE6D3') + cabeza('#FAC391') + l('M32 21.500V27M26.500 22.800L27.500 27M37.500 22.800L36.500 27', '#7A5A66', 2.200) + par(l('M15 33.500L19 35M15 39L18.500 39.300', '#7A5A66', 2.200)) + hocico('#FFF7F0') + ojos(34.500) + nariz(39.500, 2.700, '#D9668B') + boca(42.500),
  turtle: e(32, 39, 27, 25, '#6CC2A9') + par(l('M14 22L22 30M8 36L16 38', '#57AD94', 2)) + cabeza('#A9E2CC', 16, 15, 40) + ojos(38, 25.500) + mejillas(44, 21) + l('M27.500 45Q32 49.500 36.500 45'),
  otter: cuerpo('#A9866F') + redondas('#A9866F', '#D9BCA8', 16.500, 25, 4.500) + cabeza('#B8957D', 18, 16) + hocico('#F4E6DB', 10, 7.500, 42.500) + ojos() + nariz(39, 3.200) + boca(42.500) + bigotes(),
  bear: cuerpo('#B58A72') + redondas('#B58A72', '#E9CDBB') + cabeza('#C49A82') + hocico('#F5E4D8') + ojos() + mejillas() + nariz(39.500, 3) + boca(42.700),
  robin: cuerpo('#F08FA0') + cabeza('#A99BC4', 18, 17, 34) + e(32, 47, 14, 11, '#F5A0AE') + ojos(34) + pico('#F6C56F', 38) + l('M31 17Q30 11 34 9', '#A99BC4', 3),
  penguin: cuerpo('#4C5C92') + cabeza('#5B6CA8', 18.500, 18, 35) + par(e(25.500, 37.500, 8.500, 10, BLANCO)) + e(32, 43, 10, 7.500, BLANCO) + ojos(36) + mejillas(42.500, 21) + pico('#F8B877', 39.500),
  lion: Array.from({ length: 12 }, (_, i) => c(32 + 17.500 * Math.cos(i * Math.PI / 6), 36 + 16.500 * Math.sin(i * Math.PI / 6), 7.500, '#D98F73')).join('') + redondas('#F8CF98', '#FCE7CB', 20, 24, 4.500) + cabeza('#FBD8A6', 16, 15) + hocico('#FFF5E6', 7.500, 5.500) + ojos(34.500, 25.500) + nariz(39.500, 2.800) + boca(42.300),
  eagle: cuerpo('#8E6F72') + cabeza('#FFFFFF', 17.500, 17, 34) + par(p('M14.500 40L12 47L18 45L19 51L25 47L26 40Z', BLANCO)) + par(l('M19.500 30L27 32', '#8E6F72', 2.200)) + ojos(35) + p('M26.500 38Q32 34 37.500 38Q37 45 32 49Q33 44 26.500 38Z', '#F7BE6D'),
  zebra: cuerpo('#F4F3FB') + par(e(19, 19, 4.500, 8, '#F4F3FB', -18) + e(19, 20, 2.200, 5, ROSA, -18)) + p('M27 10H37L35.500 25H28.500Z', '#565181') + cabeza('#FFFFFF', 15.500, 18, 37) + par(l('M17.500 30L22.500 32M17 36.500L21 37M18.500 43L22 42', '#565181', 2.200)) + e(32, 49, 10.500, 7, '#8A84B0') + ojos(34, 26) + par(c(28.500, 48, 1.200, T)) + l('M28.500 52q3.500 2 7 0'),
  giraffe: cuerpo('#FAD694') + par(l('M26 22V12', '#E2AE6B', 3) + c(26, 10.500, 3, '#A9745F')) + lados('#FAD694', ROSA) + cabeza('#FBDDA2', 15.500, 17) + e(24, 26, 3, 2.400, '#E2AE6B') + e(39.500, 25.500, 3.200, 2.600, '#E2AE6B') + e(32, 47.500, 11, 7, '#FFF1D6') + ojos(34.500, 25) + par(c(28.800, 46, 1.100, T)) + l('M28 50q4 2.600 8 0'),
  whale: par(l('M32 17Q31 9 25 10', '#8CC7F2', 2.600)) + cuerpo('#5F8FD9') + cabeza('#6C9CE3', 22, 18, 38) + e(32, 50, 17, 9, '#E6F0FF') + l('M25 47V56M32 48V58M39 47V56', '#BFD5F5', 1.400) + ojos(37, 19) + mejillas(43, 17.500),
  owl: cuerpo('#A58BC9') + par(p('M14.500 30L13 13L27 21Z', '#A58BC9')) + cabeza('#B49CD6', 18.500, 17.500, 35) + par(c(24, 34, 8, '#F5EFFD')) + ojos(34, 24.500, 3.800) + pico('#F7C274', 39) + par(l('M22 52q2 2 4 0', '#8E74B5', 1.500)),
  deer: cuerpo('#D2A084') + par(l('M24 22Q18 17 19 8M20 15L13.500 11', '#9B7466', 2.800)) + lados('#D2A084', ROSA) + cabeza('#DDB097', 15.500, 16.500) + par(c(27, 26, 1.300, '#FFF3EA')) + c(32, 24, 1.300, '#FFF3EA') + e(32, 45.500, 9, 6.500, '#FFF3EA') + ojos(34.500, 25) + mejillas(40.500, 21) + nariz(43, 3) + boca(46),
  parrot: cuerpo('#59BFC9') + p('M30 19Q24 6 34 8Q34 12 38 9Q42 13 36 19Z', '#F28FB0') + cabeza('#6FD0D6', 18, 17.500, 35) + par(e(24, 36, 6, 7, '#F2FCFC')) + ojos(35) + p('M26 38Q32 31.500 38 38Q38 47 32 51Q33 45 26 38Z', '#F28FB0'),
  beaver: cuerpo('#94705F') + redondas('#94705F', '#C9A593', 17, 24, 5) + cabeza('#A88270') + hocico('#E8D2C5', 10, 7, 41.500) + ojos() + mejillas() + nariz(38.500, 3.400) + `<rect x="28.500" y="44" width="3.300" height="5.500" rx="1" fill="#fff"/><rect x="32.200" y="44" width="3.300" height="5.500" rx="1" fill="#fff"/>` + l('M27 43.700H37'),
  swan: p('M22 64Q24 48 22 36H42Q40 48 44 64Z', '#FFFFFF') + cabeza('#FFFFFF', 16, 15.500, 31) + p('M22 33Q32 28 42 33Q38 37 32 36Q26 37 22 33Z', '#565181') + p('M26 35Q32 31.500 38 35Q37 43 32 44Q27 43 26 35Z', '#F8AE85') + ojos(28.500, 25) + par(p('M27 16.500L25.500 10L32 14Z', '#C6BDF5')),
  seal: cuerpo('#9FB0CC') + cabeza('#AFC0DB', 19, 17.500, 36) + par(e(28.500, 42.500, 5.500, 4.700, '#EEF4FC')) + ojos(34, 23.500, 3.300) + nariz(39, 3) + l('M30.500 47.500q1.500 1.300 3 0') + bigotes(),
  falcon: cuerpo('#7481B5') + cabeza('#8793C6', 18, 17, 34) + e(32, 43, 12, 9, '#FBF7F2') + par(p('M19.500 35L27 36L24 47Q20.500 43 19.500 35Z', '#5E6AA0')) + par(c(24, 34, 4.600, '#FCE2A8')) + ojos(34, 24.500) + p('M27.500 37Q32 33.500 36.500 37Q36.500 43 32 46Q32.500 42 27.500 37Z', '#F7BE6D'),
  hippo: cuerpo('#A798CF') + redondas('#A798CF', ROSA, 18.500, 21, 4.700) + cabeza('#B5A7DA', 17, 16, 33) + e(32, 46, 17.500, 10.500, '#CDC2EA') + ojos(31) + par(e(26, 43, 1.800, 2.300, '#8473B3')) + l('M22 49Q32 54.500 42 49') + par(`<rect x="25.500" y="50.800" width="3.400" height="4" rx="1.200" fill="#fff"/>`),
  camel: cuerpo('#DDB58F') + c(32, 18, 6, '#B98C6C') + par(c(26.500, 20, 4.500, '#B98C6C')) + lados('#DDB58F', '#F6D9C2') + cabeza('#E6C4A2', 15, 17, 36) + e(32, 47.500, 11.500, 7.500, '#F6E2CE') + ojos(34.500, 25) + par(l('M21.500 32.500Q24.500 30.500 27.500 32.500', '#B98C6C', 2)) + par(l('M28 46L30 47.500')) + l('M28 51q4 2.200 8 0'),
  lynx: cuerpo('#D5B79E') + puntas('#D5B79E', '#F7E7DA') + par(l('M15.500 13L14 6.500', T, 2.200)) + par(p('M15 36L8 47L17 46L18 53L27 48Z', '#F7EBE0')) + cabeza('#E0C5AE', 17.500, 15.500) + hocico('#FFF8F2', 8, 6) + par(l('M27 23.500L27.500 27.500', '#A68470', 1.900)) + ojos(34.500) + nariz(39.500, 2.600, '#D9668B') + boca(42.300),
  moose: cuerpo('#8F6C60') + par(p('M24 23Q12 25 6 16Q4 10 8 7Q9 12 12 12Q11 7 15 5Q16 11 19 12Q19 8 22 8Q22 17 27 20Z', '#DDBB9A')) + lados('#9C786B', '#CDA896') + cabeza('#A58173', 14.500, 16.500, 36) + e(32, 48, 12, 8.500, '#C9A898') + ojos(33.500, 25.500) + par(e(27.500, 46, 1.500, 2, '#6D5048')) + l('M27 52q5 2.400 10 0'),
  raccoon: cuerpo('#9AA0BC') + puntas('#9AA0BC', '#DFE2EF') + cabeza('#B4B9D1', 18.500, 15.500) + par(p('M13.500 36Q18 29 27 31Q31 34 29 39Q22 43 13.500 36Z', '#5A5783')) + e(32, 43, 8, 6, '#F5F6FB') + par(c(24.500, 35, 2.800, BLANCO) + c(24.700, 35.200, 1.900, T)) + nariz(40.500) + boca(43.300),
  duck: cuerpo('#FBE08F') + l('M32 20Q29 12 34 10M33 19Q36 13 39 14', '#FBE08F', 3) + cabeza('#FDE9A6', 17.500, 17, 35) + ojos(33.500) + mejillas(39.500, 19) + p('M22 41Q27 36 32 38Q37 36 42 41Q40 47.500 32 47.500Q24 47.500 22 41Z', '#F9AE7E') + l('M24.500 42Q32 44.500 39.500 42', '#D9825A', 1.300),
  puppy: cuerpo('#F3E2D3') + cabeza('#FBF0E6', 17.500, 16.500) + p('M34 20.500Q49 22 49 35Q46 42 39 41Q33 36 34 20.500Z', '#D9B195') + par(e(14, 33, 5.500, 11.500, '#C2937A', 14)) + ojos(34.500) + mejillas(41.500, 21) + e(32, 47, 3, 3.600, '#F28FB0') + nariz(39.500, 3.300) + boca(43)
};
const NOMBRES = Object.keys(DIBUJOS), FONDOS = ['#E4E6FD', '#DDF3F7', '#FDE6EF', '#DFECFD', '#F0E6FB'];
const suma = (t: string) => [...t].reduce((s, x) => (s * 31 + x.codePointAt(0)!) % 9973, 7);

/** El mismo apodo recibe siempre el mismo animal; si el apodo es un animal conocido, recibe ese. */
export function animal(apodo: string) {
  const k = apodo.trim().toLowerCase(), n = suma(k), nombre = Object.hasOwn(DIBUJOS, k) ? k : NOMBRES[n % NOMBRES.length]!;
  return `<svg viewBox="0 0 64 64"><rect width="64" height="64" fill="${FONDOS[n % FONDOS.length]}"/>${DIBUJOS[nombre]}</svg>`;
}
export const ANIMALES = NOMBRES;
