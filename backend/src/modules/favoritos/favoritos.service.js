import { readFile, writeFile } from 'node:fs/promises';

const archivo = new URL('../../data/favoritos.json', import.meta.url);
const archivoMascotas = new URL('../../data/mascotas.json', import.meta.url);
let escritura = Promise.resolve();

function errorDatos(status, mensaje) {
  return Object.assign(new Error(mensaje), { status });
}

function idValido(valor) {
  const id = Number(valor);
  if (!Number.isSafeInteger(id) || id <= 0) {
    throw errorDatos(400, 'El identificador no es válido.');
  }
  return id;
}

async function leerLista(ruta) {
  let contenido;
  try {
    contenido = await readFile(ruta, 'utf8');
  } catch (error) {
    if (error.code === 'ENOENT') return [];
    throw error;
  }
  const lista = contenido.trim() ? JSON.parse(contenido) : [];
  if (!Array.isArray(lista)) throw new Error('El archivo no contiene una lista.');
  return lista;
}

function guardarCambio(operacion) {
  const resultado = escritura.then(async () => {
    const favoritos = await leerLista(archivo);
    const respuesta = await operacion(favoritos);
    await writeFile(archivo, JSON.stringify(favoritos, null, 2) + '\n', 'utf8');
    return respuesta;
  });
  escritura = resultado.catch(() => {});
  return resultado;
}

export async function listarFavoritos(usuarioId) {
  const id = idValido(usuarioId);
  await escritura;
  const favoritos = await leerLista(archivo);
  return favoritos.filter((f) => Number(f.usuarioId) === id);
}

export function agregarFavorito(usuarioId, mascotaId) {
  return guardarCambio(async (favoritos) => {
    const usuario = idValido(usuarioId);
    const mascota = idValido(mascotaId);
    const mascotas = await leerLista(archivoMascotas);
    if (!mascotas.some((m) => Number(m.id) === mascota)) {
      throw errorDatos(404, 'Mascota no encontrada.');
    }
    if (favoritos.some((f) => Number(f.usuarioId) === usuario && Number(f.mascotaId) === mascota)) {
      throw errorDatos(409, 'La mascota ya está en favoritos.');
    }
    const favorito = { usuarioId: usuario, mascotaId: mascota };
    favoritos.push(favorito);
    return favorito;
  });
}

export function quitarFavorito(usuarioId, mascotaId) {
  return guardarCambio((favoritos) => {
    const usuario = idValido(usuarioId);
    const mascota = idValido(mascotaId);
    const indice = favoritos.findIndex(
      (f) => Number(f.usuarioId) === usuario && Number(f.mascotaId) === mascota,
    );
    if (indice === -1) throw errorDatos(404, 'Favorito no encontrado.');
    return favoritos.splice(indice, 1)[0];
  });
}
