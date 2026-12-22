// A field centred on ecliptic north, for the precession experiment.
// Same catalogue and Ice Dragon as sky.js. Keep the 420-unit field and
// 136-unit radius at obliquity in step with the overlay in the guide.
const path = require('node:path');
const fs = require('node:fs');
const vm = require('node:vm');
const sharp = require('sharp');
const here = path.resolve(__dirname, '..');
const source = fs.readFileSync(path.join(here, 'catalogue.js'), 'utf8');
const cat = vm.runInNewContext(source + '; skyCatalogue');
const stars = Buffer.from(cat.stars, 'base64');
const { hypot, cos, sin, atan2, PI, min, max } = Math;
const eps = (23.44 * PI) / 180;
const ice = [46, 743, 637, 690, 1522, 178, 54];
const xy = new Map(),
  marks = [];
const precise = (n) => +n.toFixed(2);
for (let i = 0; i < (stars.length - 12) / 8; ++i) {
  const offset = 12 + 8 * i;
  const a = (stars.readUInt16LE(offset) / 65535) * 2 * PI;
  const d = ((stars.readInt16LE(offset + 2) / 32767) * PI) / 2;
  const mag = stars.readInt16LE(offset + 4) * 0.01;
  const color = stars.readInt16LE(offset + 6) * 0.001;
  // Rotate from the equatorial frame, then look outwards with the initial pole up.
  const x = -cos(a) * cos(d);
  const y = sin(a) * cos(d) * cos(eps) + sin(d) * sin(eps);
  const z = -sin(a) * cos(d) * sin(eps) + sin(d) * cos(eps);
  const r = (136 * atan2(hypot(x, y), z)) / eps;
  if (r > 184) continue;
  const px = precise(210 + (r * x) / hypot(x, y)),
    py = precise(210 - (r * y) / hypot(x, y));
  const figure = ice.includes(i);
  if (figure) xy.set(i, [px, py]);
  const fill = figure ? '#cae9ff' : color > 1 ? '#f4cba7' : color < 0.25 ? '#bedaff' : '#f2eee5';
  const size = precise(max(0.28, (6.7 - mag) * 0.355) * (figure ? 1.18 : 1));
  const opacity = figure ? 1 : precise(min(0.84, max(0.27, (7.7 - mag) / 4.2)));
  if (mag < 2.8 || figure)
    marks.push(`<circle cx="${px}" cy="${py}" r="${size * 7}" fill="url(#glow)" opacity="${opacity}"/>`);
  if (mag < 2.3 || i === 46)
    marks.push(
      `<path d="M${px - 3.5 * size} ${py}h${7 * size}M${px} ${py - 3.5 * size}v${7 * size}" stroke="${fill}" opacity="${opacity * 0.8}" stroke-width=".58"/>`,
    );
  marks.push(`<circle cx="${px}" cy="${py}" r="${size}" opacity="${opacity}" fill="${fill}"/>`);
}
if (xy.size !== 7) throw Error('Incomplete Ice Dragon');
const grid = Array.from({ length: 72 }, (_, i) => {
  const t = (2 * PI * i) / 72,
    major = i % 6 === 0;
  const line = (r) => [precise(210 + sin(t) * r), precise(210 - cos(t) * r)].join(' ');
  return `<path stroke-width="${major ? 1 : 0.5}" d="M${line(major ? 185 : 192)}L${line(197)}"/>`;
}).join('');
const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1260" height="1260" viewBox="0 0 420 420">
<defs>
 <radialGradient id="sky" cx="47%" cy="35%" r="65%"><stop stop-color="#142941"/><stop offset="1" stop-color="#040d19"/></radialGradient>
 <radialGradient id="glow"><stop stop-color="#b1d6ff" stop-opacity=".64"/><stop offset=".34" stop-color="#75b7ff" stop-opacity=".17"/><stop offset="1" stop-color="#5a96fd" stop-opacity="0"/></radialGradient>
</defs>
<circle fill="url(#sky)" cx="210" cy="210" r="205"/>
<g stroke="#c6a575" opacity=".7" fill="none">${grid}<circle cx="210" cy="210" r="201" stroke-width=".75"/><circle cx="210" cy="210" r="204" stroke-width=".45"/></g>
<g stroke="#b3d0ef" stroke-width=".45" opacity=".3" fill="none"><circle cx="210" cy="210" r="68"/><path d="M210 27V393 M27 210H393"/><path d="M210 41V379 M41 210H379" transform="rotate(45,210,210)"/></g>
<polyline points="${[...ice, 690].map((i) => xy.get(i).join(',')).join(' ')}" fill="none" stroke="#aad6ff" opacity=".77" stroke-width=".95"/>
${marks.join('')}
</svg>`;
sharp(Buffer.from(svg))
  .webp({ quality: 93, alphaQuality: 96, effort: 5 })
  .toFile(path.join(here, 'guide', 'pole.webp'))
  .then((info) => console.log('Pole chart', info.size, 'bytes, eye at', xy.get(46)))
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  });
