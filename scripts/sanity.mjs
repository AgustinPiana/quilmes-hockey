// Trae las novedades cargadas en el panel (Sanity) y las convierte al formato del sitio.
// Si el panel no está configurado o no responde, se usan las de content/novedades.mjs.

const esc = (s = '') =>
  String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

const consulta = `*[_type == "novedad" && defined(slug.current) && !(_id in path("drafts.**"))]
  | order(coalesce(fecha, "1900-01-01") desc, _createdAt desc) {
    titulo, "slug": slug.current, fecha, etiqueta, categoria, resumen,
    "foto": imagen{ alt, hotspot, "url": asset->url, "dim": asset->metadata.dimensions },
    cuerpo[]{ ..., _type == "image" => { alt, epigrafe, "url": asset->url, "dim": asset->metadata.dimensions } },
    enlace
  }`;

// Imagen de Sanity a un ancho máximo, con formato automático (webp/avif según el navegador)
function urlImagen(url, ancho = 1600) {
  return `${url}?w=${ancho}&fit=max&auto=format&q=80`;
}
function medidas(dim, ancho = 1600) {
  if (!dim) return { w: ancho, h: Math.round(ancho * 0.66) };
  const f = Math.min(1, ancho / dim.width);
  return { w: Math.round(dim.width * f), h: Math.round(dim.height * f) };
}

function idYoutube(url = '') {
  const m = url.match(/(?:youtu\.be\/|v=|embed\/|shorts\/)([\w-]{11})/);
  return m ? m[1] : null;
}

// Texto de la nota (Portable Text) a HTML
function spans(bloque) {
  const defs = Object.fromEntries((bloque.markDefs || []).map((d) => [d._key, d]));
  return (bloque.children || [])
    .map((c) => {
      let t = esc(c.text || '').replace(/\n/g, '<br>');
      for (const m of c.marks || []) {
        if (m === 'strong') t = `<strong>${t}</strong>`;
        else if (m === 'em') t = `<em>${t}</em>`;
        else if (defs[m]?._type === 'link' && defs[m].href) {
          const href = defs[m].href;
          const fuera = /^https?:\/\//.test(href) ? ' target="_blank" rel="noopener"' : '';
          t = `<a href="${esc(href)}"${fuera}>${t}</a>`;
        }
      }
      return t;
    })
    .join('');
}

export function cuerpoHtml(bloques = [], registrar) {
  let html = '';
  let lista = null;
  const cerrarLista = () => {
    if (lista) html += lista === 'number' ? '</ol>' : '</ul>';
    lista = null;
  };
  for (const b of bloques) {
    if (b._type === 'block' && b.listItem) {
      if (lista !== b.listItem) {
        cerrarLista();
        lista = b.listItem;
        html += lista === 'number' ? '<ol>' : '<ul>';
      }
      html += `<li>${spans(b)}</li>`;
      continue;
    }
    cerrarLista();
    if (b._type === 'block') {
      const contenido = spans(b);
      if (!contenido.trim()) continue;
      html += b.style === 'h3' ? `<h3>${contenido}</h3>` : `<p>${contenido}</p>`;
    } else if (b._type === 'image' && b.url) {
      const src = urlImagen(b.url, 1400);
      const { w, h } = medidas(b.dim, 1400);
      registrar?.(src, w, h);
      html += `<figure><img src="${src}" alt="${esc(b.alt || b.epigrafe || '')}" width="${w}" height="${h}" loading="lazy" decoding="async">${b.epigrafe ? `<figcaption>${esc(b.epigrafe)}</figcaption>` : ''}</figure>`;
    } else if (b._type === 'video') {
      const id = idYoutube(b.url);
      if (id) html += `<div class="video"><iframe src="https://www.youtube-nocookie.com/embed/${id}" title="Video" loading="lazy" allow="accelerometer; encrypted-media; gyroscope; picture-in-picture" allowfullscreen></iframe></div>`;
    }
  }
  cerrarLista();
  return html;
}

export async function cargarNovedades(config, locales, registrar) {
  const { projectId, dataset = 'production' } = config || {};
  if (!projectId || projectId === 'PENDIENTE') {
    console.log('Novedades: panel sin configurar, uso content/novedades.mjs');
    return locales;
  }
  const url = `https://${projectId}.api.sanity.io/v2025-02-19/data/query/${dataset}?query=${encodeURIComponent(consulta)}&perspective=published`;
  try {
    const r = await fetch(url);
    if (!r.ok) throw new Error(`HTTP ${r.status}`);
    const { result } = await r.json();
    if (!Array.isArray(result) || !result.length) throw new Error('sin novedades publicadas');
    const notas = result.map((n) => {
      const imagen = n.foto?.url ? urlImagen(n.foto.url, 1600) : '/og.jpg';
      if (n.foto?.url) {
        const { w, h } = medidas(n.foto.dim, 1600);
        registrar?.(imagen, w, h);
      }
      return {
        slug: n.slug,
        fecha: n.fecha || null,
        etiqueta: n.etiqueta || '',
        categoria: n.categoria || 'Club',
        titulo: n.titulo,
        resumen: n.resumen || '',
        imagen,
        imagenSocial: n.foto?.url ? `${n.foto.url}?w=1200&h=630&fit=crop&auto=format&q=80` : null,
        imagenAlt: n.foto?.alt || '',
        foco: n.foto?.hotspot ? `${Math.round(n.foto.hotspot.x * 100)}% ${Math.round(n.foto.hotspot.y * 100)}%` : null,
        cuerpo: cuerpoHtml(n.cuerpo, registrar),
        enlace: n.enlace?.url && n.enlace?.texto ? n.enlace : null,
      };
    });
    console.log(`Novedades: ${notas.length} desde el panel`);
    return notas;
  } catch (e) {
    console.warn(`Novedades: no pude leer el panel (${e.message}), uso content/novedades.mjs`);
    return locales;
  }
}
