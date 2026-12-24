/** The Finly mark: one black-and-white logo everywhere (home screen, splash, app, emails). */
const DEFS = `<linearGradient id="fb" x1=".2" y1="0" x2=".8" y2="1"><stop offset="0" stop-color="#3A3A3E"/><stop offset=".5" stop-color="#17171A"/><stop offset="1" stop-color="#050506"/></linearGradient>
<radialGradient id="fh" cx=".3" cy=".12" r=".75"><stop offset="0" stop-color="#FFFFFF" stop-opacity=".22"/><stop offset="1" stop-color="#FFFFFF" stop-opacity="0"/></radialGradient>
<linearGradient id="fw" gradientUnits="userSpaceOnUse" x1="330" y1="180" x2="700" y2="850"><stop offset="0" stop-color="#FFFFFF"/><stop offset=".55" stop-color="#EDEDF0"/><stop offset="1" stop-color="#B9B9C0"/></linearGradient>`;
const RING = 'cx="512" cy="512" r="296" fill="none" stroke-width="40" stroke-linecap="round" stroke-dasharray="1560 300" transform="rotate(-6 512 512)"';
const F = 'M398 344H630V428H486V486H584V562H486V680H398Z';
/** The mark is extruded: the same shape stepped down in darker greys, then the lit face on top. */
const side = Array.from({ length:14 }, (_, i) => { const k = 14 - i, s = 60 + i * 5, c = `rgb(${s},${s},${s + 4})`;
  return `<g transform="translate(${k * 1.5} ${k * 2.6})"><circle ${RING} stroke="${c}"/><path d="${F}" fill="${c}" stroke="${c}" stroke-width="18" stroke-linejoin="round"/></g>`; }).join('');
export const MARK = `${side}<circle ${RING} stroke="url(#fw)"/><path d="${F}" fill="url(#fw)" stroke="url(#fw)" stroke-width="18" stroke-linejoin="round"/>`;
const BACK = '<rect width="1024" height="1024" fill="url(#fb)"/><rect width="1024" height="1024" fill="url(#fh)"/>';

export function logoSVG({ back = true, mark = true, rounded = false, scale = 1 } = {}){
  const m = mark ? (scale === 1 ? MARK : `<g transform="translate(${512 * (1 - scale)} ${512 * (1 - scale)}) scale(${scale})">${MARK}</g>`) : '';
  const body = (back ? BACK : '') + m;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="1024" viewBox="0 0 1024 1024"><defs>${DEFS}${rounded ? '<clipPath id="fc"><rect width="1024" height="1024" rx="236"/></clipPath>' : ''}</defs>${rounded ? `<g clip-path="url(#fc)">${body}</g>` : body}</svg>`;
}
