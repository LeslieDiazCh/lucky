// Dibujos propios en SVG. Cada función devuelve texto SVG.
import type { Habilidad, IdHabilidad } from '@feria/nucleo';

const T = '#17324D';
const rad = (a: number) => (a - 90) * Math.PI / 180;
const pt = (x: number, y: number, r: number, a: number): [string, string] => [(x + r * Math.cos(rad(a))).toFixed(1), (y + r * Math.sin(rad(a))).toFixed(1)];
const porcion = (x: number, y: number, r: number, a0: number, a1: number) => `M${x} ${y}L${pt(x, y, r, a0)}A${r} ${r} 0 ${a1 - a0 > 180 ? 1 : 0} 1 ${pt(x, y, r, a1)}Z`;
const txt = (x: number | string, y: number, t: string | number, s = 22, c = T) => `<text x="${x}" y="${y}" font-size="${s}" fill="${c}" text-anchor="middle" font-weight="700">${t}</text>`;
const frac = (x: number, y: number, f: string, s = 30, c = T) => {
  const [a = '', b = ''] = f.split('/');
  return `<g>${txt(x, y - s * .22, a, s, c)}<rect x="${x - s * .48}" y="${y}" width="${s * .96}" height="3.5" rx="1.7" fill="${c}"/>${txt(x, y + s * .98, b, s, c)}</g>`;
};
const etiqueta = (x: number, y: number, f: string) => `<rect x="${x - 34}" y="${y - 40}" width="68" height="84" rx="14" fill="#fff" stroke="#F0CF9F" stroke-width="3"/>${frac(x, y, f, 30)}`;
const svg = (w: number, h: number, c: string, t: string) => `<svg viewBox="0 0 ${w} ${h}" role="group" aria-label="${t}">${c}</svg>`;
const boton = (si: boolean, i: number, on: boolean, t: string) => si ? `class="toca" data-i="${i}" role="button" tabindex="0" aria-pressed="${on}" aria-label="${t}"` : '';

export function pizza(n: number, k: number, ayuda: boolean) {
  const x = 210, y = 200, r = 165, paso = 360 / n;
  let s = `<circle cx="${x}" cy="${y}" r="190" fill="#fff" stroke="#CFE8F5" stroke-width="5"/><circle cx="${x}" cy="${y}" r="174" fill="#F2FAFE"/>`;
  for (let i = 0; i < n; i++) {
    const a = i * paso, m = a + paso / 2;
    if (i >= k) { s += `<path d="${porcion(x, y, r - 4, a, a + paso)}" fill="none" stroke="#9CC9DF" stroke-width="3" stroke-dasharray="9 8"/>`; continue; }
    s += `<g transform="translate(${(7 * Math.cos(rad(m))).toFixed(1)} ${(7 * Math.sin(rad(m))).toFixed(1)})"><path d="${porcion(x, y, r, a, a + paso)}" fill="#EFA24B"/><path d="${porcion(x, y, r - 15, a, a + paso)}" fill="#FFD86B"/>`;
    const toppings: [number, number][] = n > 5 ? [[112, 0], [62, 0]] : [[118, -20], [112, 22], [62, 0]];
    for (const [d, o] of toppings) {
      const [cx, cy] = pt(x, y, d, m + o);
      s += `<circle cx="${cx}" cy="${cy}" r="15" fill="#F0654E"/><circle cx="${+cx - 4}" cy="${+cy - 4}" r="4" fill="#FF9A85"/>`;
    }
    const [hx, hy] = pt(x, y, 90, m + (n > 5 ? 14 : 4));
    s += `<ellipse cx="${hx}" cy="${hy}" rx="9" ry="5" fill="#4FB06D" transform="rotate(${m} ${hx} ${hy})"/></g>`;
  }
  if (ayuda) for (let i = 0; i < n; i++) {
    const [cx, cy] = pt(x, y, 92, i * paso + paso / 2);
    s += `<circle cx="${cx}" cy="${cy}" r="21" fill="${i < k ? '#fff' : '#E3F3FB'}" stroke="${T}" stroke-width="2.5"/>${txt(cx, +cy + 8, i + 1)}`;
  }
  return svg(420, 400, s, `Pizza de ${n} porciones iguales; quedan ${k}`);
}

export function barra(n: number, sel: Set<number>, ayuda: boolean, activo = false) {
  const col = n / 2, w = 420 / col, h = 112;
  let s = `<rect x="14" y="30" width="452" height="256" rx="22" fill="#FFF" stroke="#F0CF9F" stroke-width="4"/>`;
  for (let i = 0; i < n; i++) {
    const x = 30 + (i % col) * w, y = 46 + Math.floor(i / col) * h, si = sel.has(i);
    s += `<g ${boton(activo, i, si, `Parte ${i + 1}`)}><rect x="${x + 4}" y="${y + 4}" width="${w - 8}" height="${h - 8}" rx="12" fill="${si ? '#8A5136' : '#F3E3D6'}" stroke="${si ? '#6E3D27' : '#D9BFA9'}" stroke-width="3"/><rect x="${x + 17}" y="${y + 17}" width="${w - 34}" height="${h - 34}" rx="8" fill="${si ? '#A4674A' : '#FAF0E7'}"/>${ayuda ? txt(x + w / 2, y + h / 2 + 9, i + 1, 26, si ? '#fff' : T) : ''}</g>`;
  }
  return svg(480, 316, s, `Barra de chocolate de ${n} partes iguales, ${sel.size} marcadas`);
}

function jarra(x: number, n: number, partes: number[], f: string | null, tapada: boolean, colores: string[]) {
  const top = 70, alto = 220, u = alto / n, id = `j${x}-${n}-${tapada ? 't' : 'v'}-${partes.join('-')}`;
  const forma = `M${x - 62} ${top - 14}H${x + 62}L${x + 70} ${top + alto - 18}Q${x + 70} ${top + alto} ${x + 50} ${top + alto}H${x - 50}Q${x - 70} ${top + alto} ${x - 70} ${top + alto - 18}Z`;
  let s = `<path d="M${x + 62} 106q52 0 48 56t-46 62" fill="none" stroke="#9CCFE5" stroke-width="14"/><clipPath id="${id}"><path d="${forma}"/></clipPath><path d="${forma}" fill="#F4FBFE"/><g clip-path="url(#${id})">`;
  if (tapada) {
    // Funda de tela con tapa: oculta cuánto jugo hay
    s += `<rect x="${x - 80}" y="${top - 20}" width="160" height="250" fill="#E4EEF6"/>`;
    for (let i = 0; i < 7; i++) s += `<path d="M${x - 72 + i * 24} ${top - 20}v250" stroke="#CFDFEB" stroke-width="7"/>`;
    s += txt(x, top + 132, '?', 64, '#6E8CA3');
  } else {
    let y = top + alto;
    partes.forEach((p, k) => { y -= p * u; s += `<rect x="${x - 80}" y="${y}" width="160" height="${p * u}" fill="${colores[k]}"/>`; });
    for (let i = 1; i < n; i++) s += `<path d="M${x - 80} ${top + i * u}H${x + 80}" stroke="${T}" stroke-width="2.5" stroke-dasharray="7 6" opacity=".55"/>`;
  }
  return s + `</g><path d="${forma}" fill="none" stroke="#9CCFE5" stroke-width="6" stroke-linejoin="round"/>` + (tapada ? `<rect x="${x - 72}" y="${top - 30}" width="144" height="22" rx="11" fill="#9CCFE5"/><circle cx="${x}" cy="${top - 38}" r="11" fill="#9CCFE5"/>` : '') + (f ? etiqueta(x, 348, f) : '');
}
export const jarras = (d: number, a: number, b: number, ver: boolean) => svg(520, 400, jarra(130, d, [a], `${a}/${d}`, !ver, ['#FFA94D']) + jarra(370, d, [b], `${b}/${d}`, !ver, ['#FF8FA3']), `Dos jarras iguales: ${a}/${d} y ${b}/${d}`);
export const suma = (d: number, a: number, b: number, ver: boolean) => svg(ver ? 710 : 520, 400, ver
  ? jarra(88, d, [a], `${a}/${d}`, false, ['#9B5DC4']) + txt(235, 196, '+', 44) + jarra(330, d, [b], `${b}/${d}`, false, ['#C08AE0']) + txt(477, 196, '=', 44) + jarra(572, d, [b, a], null, false, ['#C08AE0', '#9B5DC4'])
  : jarra(110, d, [a], `${a}/${d}`, false, ['#9B5DC4']) + txt(252, 196, '+', 50) + jarra(370, d, [b], `${b}/${d}`, false, ['#C08AE0']), `Jarras con ${a}/${d} y ${b}/${d} de refresco de uva`);

function pastel(x: number, n: number, ver: boolean) {
  if (!ver) return `<path d="M${x - 92} 130h184v150a14 14 0 0 1-14 14h-156a14 14 0 0 1-14-14z" fill="#FFD9E2"/><rect x="${x - 15}" y="130" width="30" height="164" fill="#fff"/><rect x="${x - 104}" y="98" width="208" height="46" rx="14" fill="#FFB3C4"/><rect x="${x - 15}" y="98" width="30" height="46" fill="#fff"/><path d="M${x} 98C${x - 70} 30 ${x - 96} 98 ${x} 98C${x + 96} 98 ${x + 70} 30 ${x} 98" fill="#fff" stroke="#FF8FA3" stroke-width="5"/>` + etiqueta(x, 348, `1/${n}`);
  let s = `<circle cx="${x}" cy="175" r="118" fill="#fff" stroke="#CFE8F5" stroke-width="5"/>`;
  for (let i = 0; i < n; i++) s += `<path d="${porcion(x, 175, 100, i * 360 / n, (i + 1) * 360 / n)}" fill="${i ? '#FFEBC8' : '#FF8FA3'}" stroke="#fff" stroke-width="5"/>`;
  const [cx, cy] = pt(x, 175, 66, 180 / n);
  return s + `<circle cx="${cx}" cy="${cy}" r="9" fill="#D9304C"/>` + etiqueta(x, 348, `1/${n}`);
}
export const pasteles = (a: number, b: number, ver: boolean) => svg(520, 400, pastel(130, a, ver) + pastel(390, b, ver), `Dos pasteles iguales, uno cortado en ${a} partes y otro en ${b}`);

export function equivalentes(d: number, e: number, ver: boolean) {
  const fila = (y: number, n: number, k: number, f: string) => {
    const w = 440 / n; let s = '';
    for (let i = 0; i < n; i++) s += `<rect x="${30 + i * w + 2}" y="${y}" width="${w - 4}" height="92" rx="10" fill="${i < k ? '#A4674A' : '#FAF0E7'}" stroke="${i < k ? '#6E3D27' : '#D9BFA9'}" stroke-width="3"/>`;
    return s + frac(518, y + 44, f, 30);
  };
  return svg(560, 300, fila(30, d, 1, `1/${d}`) + fila(166, e, ver ? e / d : 0, `?/${e}`)
    + (ver ? `<path d="M${30 + 440 / d} 18V272" stroke="#1E8E5A" stroke-width="4" stroke-dasharray="9 7"/>` : ''), `Una barra en ${d} partes y otra igual en ${e} partes`);
}

export function recta(n: number, sel: number | undefined, ayuda: boolean, activo = false) {
  const X = (i: number) => 50 + i * 460 / n;
  let s = `<path d="M50 170H510" stroke="#fff" stroke-width="34" stroke-linecap="round"/><path d="M50 170H510" stroke="#F6C76B" stroke-width="22" stroke-linecap="round"/><path d="M50 170H510" stroke="#fff" stroke-width="3" stroke-dasharray="12 12"/>`;
  if (ayuda) for (let i = 0; i < n; i++) s += `<path d="M${X(i) + 5} 138Q${(X(i) + X(i + 1)) / 2} 62 ${X(i + 1) - 5} 138" fill="none" stroke="#2F80C2" stroke-width="4" stroke-dasharray="8 6"/>${frac((X(i) + X(i + 1)) / 2, 50, `1/${n}`, 22, '#1F5F94')}`;
  for (let i = 0; i <= n; i++) {
    const on = sel === i, cero = i === 0;
    s += `<g ${boton(activo && !cero, i, on, `Punto ${i} después del cero`)}><circle cx="${X(i)}" cy="170" r="36" fill="transparent"/><circle cx="${X(i)}" cy="170" r="${on ? 24 : 17}" fill="${on ? '#FFC93C' : cero ? T : '#fff'}" stroke="${T}" stroke-width="4"/></g>`;
  }
  return svg(560, 260, s + txt(X(0), 236, '0', 30) + txt(X(n), 236, '1', 30), `Recta de 0 a 1 dividida en ${n} partes iguales`);
}

export function galletas(total: number, sel: Set<number>, d: number, ayuda: boolean, activo = false) {
  const tam = total / d, W = 480 / d;
  let s = '';
  if (ayuda) for (let k = 0; k < d; k++) s += `<rect x="${26 + k * W}" y="24" width="${W - 12}" height="276" rx="26" fill="#fff" stroke="#9CCFE5" stroke-width="4"/>`;
  else s = `<rect x="18" y="18" width="484" height="290" rx="34" fill="#fff" stroke="#CFE8F5" stroke-width="5"/>`;
  for (let i = 0; i < total; i++) {
    let x = 80 + (i % 4) * 120, y = 72 + Math.floor(i / 4) * 92;
    if (ayuda) {
      const k = Math.floor(i / tam), j = i % tam, dos = tam > 3;
      x = 26 + k * W + (W - 12) * (dos ? (j % 2 ? .74 : .26) : .5);
      y = dos ? 105 + Math.floor(j / 2) * 112 : 74 + j * 88;
    }
    const on = sel.has(i);
    s += `<g ${boton(activo, i, on, `Galleta ${i + 1}`)} transform="translate(${x.toFixed(1)} ${y}) scale(${ayuda ? .74 : 1})"><circle r="46" fill="transparent"/>${on ? '<circle r="43" fill="#FFE9A8" stroke="#E0A100" stroke-width="4"/>' : ''}<ellipse cy="16" rx="36" ry="13" fill="#E9BE84"/><path d="M-36 9v7a36 13 0 0 0 72 0v-7z" fill="#E9BE84"/><path d="M-37 3v6a37 13 0 0 0 74 0v-6z" fill="#A8622F"/><path d="M-36 -7v9a36 13 0 0 0 72 0v-9z" fill="#F0CB95"/><ellipse cy="-7" rx="36" ry="13" fill="#FBE6C4"/><path d="M-23 -8q4 -8 14 -6q8 -5 18 0q12 -1 13 6q-5 7 -14 5q-9 5 -17 0q-11 2 -14 -5z" fill="#fff"/></g>`;
  }
  return svg(520, 326, s, `${total} galletas, ${sel.size} elegidas`);
}

// Lucky, el gato guía
export type Gesto = 'feliz' | 'piensa';
function gato(gesto: Gesto) {
  const piensa = gesto === 'piensa', crema = '#FFFDF8', borde = '#DDBF98';
  // Ojos grandes con brillo; al pensar miran hacia arriba
  const ojo = (x: number) => `<ellipse cx="${x}" cy="97" rx="13" ry="15" fill="#2B3A55"/><ellipse cx="${x}" cy="103" rx="8" ry="7" fill="#5B79A8" opacity=".7"/><circle cx="${x + 4}" cy="${piensa ? 90 : 91}" r="5" fill="#fff"/><circle cx="${x - 5}" cy="${piensa ? 97 : 102}" r="2.6" fill="#fff"/>`;
  const boca = piensa ? `<path d="M94 121q6 4 12 0" fill="none" stroke="#7A4B3A" stroke-width="3.2" stroke-linecap="round"/>`
    : `<path d="M93 119q7 13 14 0z" fill="#F58F84"/><path d="M86 117q7 7 14 0q7 7 14 0" fill="none" stroke="#7A4B3A" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/>`;
  const pata = (x: number) => `<ellipse cx="${x}" cy="219" rx="17" ry="11" fill="${crema}" stroke="${borde}" stroke-width="3"/><path d="M${x - 5} 220v5M${x + 5} 220v5" stroke="${borde}" stroke-width="2.4" stroke-linecap="round"/>`;
  return `<g class="gato"><path d="M136 208q44 2 42-32q-2-18 10-22" fill="none" stroke="#F8B877" stroke-width="19" stroke-linecap="round"/><path d="M180 163q1-7 8-9" fill="none" stroke="${crema}" stroke-width="19" stroke-linecap="round"/>
  <path d="M56 219q-8-70 44-74q52 4 44 74z" fill="${crema}" stroke="${borde}" stroke-width="3"/>${pata(76)}${pata(124)}
  <path d="M36 78Q26 34 40 20Q48 14 84 42z" fill="#F8B877" stroke="${borde}" stroke-width="3" stroke-linejoin="round"/><path d="M164 78Q174 34 160 20Q152 14 116 42z" fill="#C9A184" stroke="${borde}" stroke-width="3" stroke-linejoin="round"/>
  <path d="M44 58Q39 38 46 32Q52 31 68 45zM156 58Q161 38 154 32Q148 31 132 45z" fill="#FFCFC6"/>
  <path d="M100 34C150 34 178 62 178 97C178 132 146 149 100 149C54 149 22 132 22 97C22 62 50 34 100 34z" fill="${crema}" stroke="${borde}" stroke-width="3"/>
  <path d="M96 35.600C56 36 26 58 23.600 92C50 92 78 78 86 56C89 47 92 41 96 35.600z" fill="#F8B877"/><path d="M104 35.600C144 36 174 58 176.400 92C150 92 122 78 114 56C111 47 108 41 104 35.600z" fill="#C9A184"/>
  <ellipse cx="46" cy="117" rx="13" ry="9" fill="#FFB3AC" opacity=".8"/><ellipse cx="154" cy="117" rx="13" ry="9" fill="#FFB3AC" opacity=".8"/>${ojo(70)}${ojo(130)}
  ${piensa ? `<path d="M120 72q10-6 19 0" fill="none" stroke="#7A4B3A" stroke-width="3.2" stroke-linecap="round"/>` : ''}<path d="M95 110q5-3 10 0q-1 6-5 7q-4-1-5-7z" fill="#F08A80"/>${boca}
  <path d="M68 151q32 14 64 0" fill="none" stroke="#2FB9A0" stroke-width="10" stroke-linecap="round"/><circle cx="100" cy="164" r="10" fill="#FFC93C" stroke="#E0A100" stroke-width="2.4"/><path d="M94 166h12" stroke="#B87F00" stroke-width="2.4" stroke-linecap="round"/></g>`;
}
export const lucky = (gesto: Gesto) => `<svg viewBox="0 0 205 234" role="img" aria-label="Lucky, el gato de la feria">${gato(gesto)}</svg>`;

const ICONOS: Record<IdHabilidad, string> = {
  representar: `<path d="M-30 18L0 -30L30 18Q0 30 -30 18z" fill="#FFD86B"/><path d="M-30 18Q0 30 30 18L34 25Q0 40 -34 25z" fill="#EFA24B"/><circle cx="-6" cy="8" r="7" fill="#F0654E"/><circle cx="9" cy="10" r="6" fill="#F0654E"/><circle cx="1" cy="-9" r="5" fill="#F0654E"/>`,
  comparar: `<path d="M-20 -26h40l-5 56h-30z" fill="#FFA94D"/><path d="M-20 -26h40l-1.4 14h-37.2z" fill="#EAF7FD"/><path d="M6 -26L14 -42" stroke="#F0654E" stroke-width="6" stroke-linecap="round"/><circle cx="-18" cy="-24" r="10" fill="#FFD23F" stroke="#fff" stroke-width="3"/>`,
  ubicar: `<path d="M-38 24Q0 -34 38 24" fill="none" stroke="#B97345" stroke-width="10"/><path d="M-20 4V24M0 -5V24M20 4V24" stroke="#B97345" stroke-width="6"/><path d="M-42 26H42" stroke="#8A5136" stroke-width="8" stroke-linecap="round"/>`,
  calcular: `<ellipse cy="16" rx="36" ry="13" fill="#E9BE84"/><path d="M-36 9v7a36 13 0 0 0 72 0v-7z" fill="#E9BE84"/><path d="M-37 3v6a37 13 0 0 0 74 0v-6z" fill="#A8622F"/><path d="M-36 -7v9a36 13 0 0 0 72 0v-9z" fill="#F0CB95"/><ellipse cy="-7" rx="36" ry="13" fill="#FBE6C4"/><path d="M-23 -8q4 -8 14 -6q8 -5 18 0q12 -1 13 6q-5 7 -14 5q-9 5 -17 0q-11 2 -14 -5z" fill="#fff"/>`
};
export const COLORES: Record<IdHabilidad, [string, string]> = { representar: ['#FF7F6B', '#FFE1DB'], comparar: ['#FFB534', '#FFF0CC'], ubicar: ['#2FB9A0', '#D5F4EE'], calcular: ['#A97BDB', '#EDE1FA'] };

function isla(x: number, y: number, h: Habilidad, estado: 'lista' | 'actual' | 'espera') {
  const c = COLORES[h.id][0], actual = estado === 'actual';
  let toldo = '';
  for (let i = 0; i < 6; i++) toldo += `<path d="M${-78 + i * 26} -112h26v30a13 13 0 0 1 -26 0z" fill="${i % 2 ? '#fff' : c}"/>`;
  return `<g transform="translate(${x} ${y})" class="isla ${estado}" ${actual ? `data-ir role="button" tabindex="0" aria-label="Ir al puesto ${h.puesto}"` : ''}>
  <g transform="scale(1 1.32)"><path d="M-135 4Q-96 84 -34 96Q0 128 36 94Q98 82 135 4z" fill="#C9B6F2"/><path d="M-110 24Q-70 78 -28 84Q0 104 24 80Q60 70 82 40z" fill="#DCCDF9"/></g>
  <ellipse rx="140" ry="36" fill="#7ED6A0"/><ellipse cy="-6" rx="132" ry="29" fill="#A5E8BD"/>
  <path d="M-70 -80V-6M70 -80V-6" stroke="#C98A56" stroke-width="9"/><rect x="-74" y="-92" width="148" height="66" fill="#FFF8E8"/><g transform="translate(0 -58) scale(.72)">${ICONOS[h.id]}</g>
  <rect x="-82" y="-34" width="164" height="32" rx="8" fill="${c}"/><rect x="-82" y="-34" width="164" height="10" rx="5" fill="#fff" opacity=".35"/>${toldo}<rect x="-84" y="-120" width="168" height="13" rx="6" fill="${c}"/>
  <circle cx="-110" cy="-14" r="13" fill="#58C183"/><circle cx="-96" cy="-8" r="10" fill="#6FD096"/><circle cx="108" cy="-10" r="11" fill="#58C183"/>
  <rect x="-116" y="20" width="232" height="64" rx="20" fill="#FFFDF6" stroke="${actual ? '#FFC93C' : '#fff'}" stroke-width="5"/>${txt(0, 47, h.puesto, 20)}
  ${txt(0, 71, actual ? '¡Vamos aquí!' : estado === 'lista' ? '✓ Visitado' : 'Más adelante', 15, estado === 'espera' ? '#4A667B' : '#1B7A4C')}</g>`;
}

const POS: [number, number][] = [[190, 260], [490, 465], [790, 260], [1085, 465]];
export function mapa(H: Habilidad[], paso: number) {
  const r = 'M-60 200C60 210 60 290 190 290S350 505 490 495S660 290 790 290S950 505 1085 495S1240 445 1350 455';
  let s = `<path d="${r}" fill="none" stroke="#fff" stroke-width="68" opacity=".85"/><path d="${r}" fill="none" stroke="#7CC8F2" stroke-width="50"/><path d="${r}" fill="none" stroke="#B7E4FB" stroke-width="30"/><path d="${r}" class="corriente" fill="none" stroke="#fff" stroke-width="5" stroke-dasharray="34 46" stroke-linecap="round"/>`;
  H.forEach((h, i) => { s += isla(...POS[i]!, h, i < paso ? 'lista' : i === paso ? 'actual' : 'espera'); });
  const [x, y] = POS[Math.min(paso, 3)]!;
  return `<svg viewBox="0 100 1280 510" class="mapa" role="group" aria-label="Mapa de la feria">${s}<g transform="translate(${x + 66} ${y - 128}) scale(.6)" pointer-events="none">${gato('feliz')}</g></svg>`;
}
