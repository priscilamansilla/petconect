import { readFileSync, writeFileSync, rmSync, existsSync } from 'node:fs';
import { join } from 'node:path';

const DIST = 'dist';
const INDEX = join(DIST, 'index.html');

if (!existsSync(INDEX)) {
  console.error(`No encontré ${INDEX}. Compilá primero con: npm run build`);
  process.exit(1);
}

let html = readFileSync(INDEX, 'utf8');
const usados = [];

// Un '</script>' dentro del código cortaría la etiqueta antes de tiempo.
function escaparCierres(codigo) {
  return codigo.replace(/<\/script>/gi, '<\\/script>');
}

// <script type="module" crossorigin src="./assets/xxx.js"></script>
html = html.replace(
  /<script\b[^>]*\bsrc="\.\/([^"]+)"[^>]*><\/script>/gi,
  (etiqueta, ruta) => {
    const archivo = join(DIST, ruta);
    if (!existsSync(archivo)) return etiqueta;
    usados.push(archivo);
    const codigo = escaparCierres(readFileSync(archivo, 'utf8'));
    return `<script type="module">\n${codigo}\n</script>`;
  },
);

// <link rel="stylesheet" crossorigin href="./assets/xxx.css">
html = html.replace(
  /<link\b[^>]*\brel="stylesheet"[^>]*\bhref="\.\/([^"]+)"[^>]*>/gi,
  (etiqueta, ruta) => {
    const archivo = join(DIST, ruta);
    if (!existsSync(archivo)) return etiqueta;
    usados.push(archivo);
    return `<style>\n${readFileSync(archivo, 'utf8')}\n</style>`;
  },
);

writeFileSync(INDEX, html, 'utf8');

// Los archivos que quedaron adentro del HTML ya no se usan.
for (const archivo of usados) rmSync(archivo, { force: true });

const peso = (Buffer.byteLength(html, 'utf8') / 1024).toFixed(0);
console.log(
  `index.html quedó con todo adentro (${peso} KB). ` +
    `Se pueden abrir haciendo doble clic.`,
);
