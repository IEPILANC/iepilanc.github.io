// Trae los titulares de Protestante Digital (diario evangélico, parte de la Alianza Evangélica Española)
// y los guarda en noticias.json para la línea de noticias de Inicio.
// Uso: node herramientas/noticias.mjs            → descarga y guarda
//      node herramientas/noticias.mjs prueba.xml → lee un archivo local (para pruebas)
// Deja fuera titulares con temas delicados para niños (ver FILTRO).
import { readFileSync, writeFileSync, existsSync } from 'node:fs';

export const FUENTES = [
  { url: 'https://protestantedigital.com/rss/portada', nombre: 'Protestante Digital' },
  { url: 'https://protestantedigital.com/rss/internacional', nombre: 'Protestante Digital' }
];
const MAX = 12, DIAS = 10;
export const FILTRO = /sexual|sexo|abuso|abusos|violaci|pederast|pornogr|aborto|eutanasia|suicid|asesin|homicid|tortur|decapit|masacre|matanza|violencia|lgtb|lgbt|trans\b|embrion|prostituc|droga|explosi|atentado|terroris/i;

function limpiar(s) {
  return String(s || '').replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1').replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#0?39;|&apos;/g, "'")
    .replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&#(\d+);/g, (_, n) => String.fromCharCode(+n))
    .replace(/\s+/g, ' ').trim();
}
function etiqueta(xml, t) { const m = xml.match(new RegExp('<' + t + '(?:\\s[^>]*)?>([\\s\\S]*?)</' + t + '>', 'i')); return m ? m[1] : ''; }

export function leerRSS(xml, fuente) {
  const items = xml.match(/<item\b[\s\S]*?<\/item>/gi) || [];
  return items.map(it => {
    const titulo = limpiar(etiqueta(it, 'title'));
    const enlace = limpiar(etiqueta(it, 'link'));
    const fecha = new Date(limpiar(etiqueta(it, 'pubDate')));
    let resumen = limpiar(etiqueta(it, 'description'));
    if (resumen.length > 180) resumen = resumen.slice(0, 177).replace(/\s+\S*$/, '') + '…';
    return { titulo, enlace, fecha: isNaN(fecha) ? null : fecha.toISOString(), resumen, fuente };
  }).filter(n => n.titulo && /^https:\/\//.test(n.enlace));
}

export function elegir(lista, ahora = new Date()) {
  const vistos = new Set(), limite = ahora - DIAS * 864e5;
  return lista
    .filter(n => !FILTRO.test(n.titulo + ' ' + n.resumen))
    .filter(n => !n.fecha || Date.parse(n.fecha) >= limite)
    .sort((a, b) => (b.fecha || '').localeCompare(a.fecha || ''))
    .filter(n => !vistos.has(n.enlace) && vistos.add(n.enlace))
    .slice(0, MAX);
}

async function main() {
  const local = process.argv[2];
  let todas = [];
  if (local) todas = leerRSS(readFileSync(local, 'utf8'), 'Prueba');
  else {
    for (const f of FUENTES) {
      try {
        const r = await fetch(f.url, { headers: { 'User-Agent': 'IEPI-LANC-app/1.0 (+https://iepilanc.github.io)' } });
        if (!r.ok) throw new Error('HTTP ' + r.status);
        const n = leerRSS(await r.text(), f.nombre);
        console.log(`${f.url}: ${n.length} titulares`);
        todas = todas.concat(n);
      } catch (e) { console.log(`::warning::No se pudo leer ${f.url}: ${e.message}`); }
    }
  }
  const noticias = elegir(todas);
  if (!noticias.length) { console.log('::warning::Sin titulares; se deja noticias.json como estaba.'); return; }
  const salida = { actualizado: new Date().toISOString(), fuente: 'Protestante Digital', sitio: 'https://protestantedigital.com', noticias };
  const ruta = new URL('../noticias.json', import.meta.url);
  const antes = existsSync(ruta) ? JSON.parse(readFileSync(ruta, 'utf8')) : null;
  if (antes && JSON.stringify(antes.noticias) === JSON.stringify(noticias)) { console.log('Sin cambios.'); return; }
  writeFileSync(ruta, JSON.stringify(salida, null, 2) + '\n');
  noticias.forEach(n => console.log(' -', n.fecha?.slice(0, 10), n.titulo));
}
if (import.meta.url === `file://${process.argv[1]}`) main();
