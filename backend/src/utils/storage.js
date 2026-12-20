// Responsable: Priscila Mansilla
//
// El "almacén" de la API: cinco archivos JSON dentro de src/data.
//
// No usamos una base de datos porque la consigna no la pide y porque así las
// tres podemos clonar el proyecto y tener los mismos datos sin instalar nada.
// Cada colección se lee del disco cuando hace falta y se vuelve a escribir
// entera cuando cambia; con doce mascotas eso es más que suficiente y evita
// tener copias desactualizadas en memoria.
//
// Los archivos de trabajo NO están en Git (se ensucian al probar y darían
// conflictos). Se crean solos a partir de src/data/semilla la primera vez que
// arranca el servidor.

import { readFileSync, writeFileSync, existsSync, copyFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const aqui = dirname(fileURLToPath(import.meta.url));
const CARPETA = join(aqui, '..', 'data');
const CARPETA_SEMILLA = join(CARPETA, 'semilla');

export const COLECCIONES = [
  'usuarios',
  'mascotas',
  'refugios',
  'solicitudes',
  'favoritos',
];

function rutaDe(coleccion) {
  return join(CARPETA, `${coleccion}.json`);
}

function rutaSemillaDe(coleccion) {
  return join(CARPETA_SEMILLA, `${coleccion}.json`);
}

// Copia la semilla sobre los archivos de trabajo. Con reemplazar = false solo
// crea los que faltan, que es lo que pasa al clonar el proyecto.
export function restablecerDatos(reemplazar = true) {
  const creadas = [];
  for (const coleccion of COLECCIONES) {
    if (reemplazar || !existsSync(rutaDe(coleccion))) {
      copyFileSync(rutaSemillaDe(coleccion), rutaDe(coleccion));
      creadas.push(coleccion);
    }
  }
  return creadas;
}

export function leer(coleccion) {
  return JSON.parse(readFileSync(rutaDe(coleccion), 'utf8'));
}

export function escribir(coleccion, datos) {
  writeFileSync(rutaDe(coleccion), JSON.stringify(datos, null, 2) + '\n', 'utf8');
  return datos;
}

// Siguiente id libre de la colección. Los datos de ejemplo usan números
// correlativos desde 1, así que seguimos con esa numeración.
export function proximoId(coleccion) {
  const datos = leer(coleccion);
  if (datos.length === 0) return 1;
  return Math.max(...datos.map((item) => Number(item.id) || 0)) + 1;
}

// Atajo para los módulos: busca un registro por id dentro de una colección.
export function buscarPorId(coleccion, id) {
  return leer(coleccion).find((item) => item.id === Number(id)) || null;
}
