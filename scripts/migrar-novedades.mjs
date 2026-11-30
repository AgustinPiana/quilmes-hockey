// Pasa las novedades de content/novedades.mjs al formato de importación de Sanity.
// Uso (una sola vez):
//   node scripts/migrar-novedades.mjs
//   cd studio && npx sanity dataset import ../dist-migracion/novedades.ndjson production --replace

import { writeFileSync, mkdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { novedades } from '../content/novedades.mjs';

const raiz = join(dirname(fileURLToPath(import.meta.url)), '..');
let n = 0;
const clave = () => 'k' + (++n).toString(36).padStart(5, '0');
const imagenLocal = (ruta) => `image@${pathToFileURL(join(raiz, 'src', ruta)).href}`;
const texto = (s) =>
  s.replace(/<br\s*\/?>/g, '\n').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/\s+/g, ' ');

// Convierte HTML simple (p, li, a, strong, em) en spans con marcas
function bloque(html, extra = {}) {
  const markDefs = [];
  const children = [];
  const re = /<a\s+href="([^"]+)"[^>]*>(.*?)<\/a>|<(strong|em)>(.*?)<\/\3>|([^<]+)|<[^>]+>/gs;
  let m;
  while ((m = re.exec(html))) {
    if (m[1]) {
      const k = clave();
      markDefs.push({ _key: k, _type: 'link', href: m[1] });
      children.push({ _type: 'span', _key: clave(), text: texto(m[2].replace(/<[^>]+>/g, '')), marks: [k] });
    } else if (m[3]) {
      children.push({ _type: 'span', _key: clave(), text: texto(m[4]), marks: [m[3]] });
    } else if (m[5]) {
      const t = texto(m[5]);
      if (t.trim()) children.push({ _type: 'span', _key: clave(), text: t, marks: [] });
    }
  }
  if (children.length) {
    children[0].text = children[0].text.replace(/^\s+/, '');
    children[children.length - 1].text = children[children.length - 1].text.replace(/\s+$/, '');
  }
  return { _type: 'block', _key: clave(), style: 'normal', markDefs, children, ...extra };
}

function cuerpo(html) {
  const out = [];
  const re = /<p>(.*?)<\/p>|<ul>(.*?)<\/ul>|<figure>\s*<img[^>]*src="([^"]+)"[^>]*alt="([^"]*)"[^>]*>.*?<\/figure>|<iframe[^>]*src="[^"]*embed\/([\w-]{11})"/gs;
  let m;
  while ((m = re.exec(html))) {
    if (m[1] !== undefined) out.push(bloque(m[1]));
    else if (m[2] !== undefined) {
      for (const li of m[2].matchAll(/<li>(.*?)<\/li>/gs)) out.push(bloque(li[1], { listItem: 'bullet', level: 1 }));
    } else if (m[3]) out.push({ _type: 'image', _key: clave(), _sanityAsset: imagenLocal(m[3]), alt: m[4] });
    else if (m[5]) out.push({ _type: 'video', _key: clave(), url: `https://www.youtube.com/watch?v=${m[5]}` });
  }
  return out;
}

// _createdAt decreciente: las notas sin fecha exacta mantienen el orden de la lista
const base = Date.parse('2026-11-30T12:00:00Z');
const lineas = novedades.map((nota, i) => ({
  _createdAt: new Date(base - i * 60000).toISOString(),
  _id: `novedad-${nota.slug}`.slice(0, 120),
  _type: 'novedad',
  titulo: nota.titulo,
  slug: { _type: 'slug', current: nota.slug },
  ...(nota.fecha ? { fecha: nota.fecha } : {}),
  ...(nota.etiqueta ? { etiqueta: nota.etiqueta } : {}),
  categoria: nota.categoria,
  resumen: nota.resumen,
  imagen: { _type: 'image', _sanityAsset: imagenLocal(nota.imagen), alt: nota.titulo },
  cuerpo: cuerpo(nota.cuerpo),
  ...(nota.enlace ? { enlace: nota.enlace } : {}),
}));

const destino = join(raiz, 'dist-migracion');
mkdirSync(destino, { recursive: true });
writeFileSync(join(destino, 'novedades.ndjson'), lineas.map((l) => JSON.stringify(l)).join('\n') + '\n');
console.log(`${lineas.length} novedades listas en dist-migracion/novedades.ndjson`);
