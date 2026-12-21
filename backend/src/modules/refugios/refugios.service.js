import { readFile, writeFile } from 'node:fs/promises';

const archivo = new URL('../../data/refugios.json', import.meta.url);
let escritura = Promise.resolve();

function errorDatos(status, mensaje) {
  return Object.assign(new Error(mensaje), { status });
}

async function leerRefugios() {
  let contenido;
  try {
    contenido = await readFile(archivo, 'utf8');
  } catch (error) {
    if (error.code === 'ENOENT') return [];
    throw error;
  }
  const refugios = contenido.trim() ? JSON.parse(contenido) : [];
  if (!Array.isArray(refugios)) throw new Error('El archivo de refugios no contiene una lista.');
  return refugios;
}

function datosRefugio(datos, requiereResponsable = true) {
  const nombre = String(datos?.nombre ?? '').trim();
  const responsable = String(datos?.responsable ?? '').trim();
  const email = String(datos?.email ?? '').trim().toLowerCase();
  const telefono = String(datos?.telefono ?? '').trim();
  const ciudad = String(datos?.ciudad ?? '').trim();
  const descripcion = String(datos?.descripcion ?? '').trim();
  if (!nombre || (requiereResponsable && !responsable) || !email || !telefono || !ciudad || !descripcion) {
    throw errorDatos(400, 'Completá nombre, responsable, correo, teléfono, ciudad y descripción.');
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw errorDatos(400, 'El correo electrónico no es válido.');
  }
  return { nombre, responsable, email, telefono, ciudad, descripcion };
}

function guardarCambio(operacion) {
  const resultado = escritura.then(async () => {
    const refugios = await leerRefugios();
    const respuesta = operacion(refugios);
    await writeFile(archivo, JSON.stringify(refugios, null, 2) + '\n', 'utf8');
    return respuesta;
  });
  escritura = resultado.catch(() => {});
  return resultado;
}

export async function listarRefugios() {
  await escritura;
  return leerRefugios();
}

export function crearRefugio(datos) {
  return guardarCambio((refugios) => {
    const perfil = datosRefugio(datos);
    if (refugios.some((r) => String(r.email).toLowerCase() === perfil.email)) {
      throw errorDatos(409, 'Ya existe un refugio con ese correo.');
    }
    const id = Math.max(0, ...refugios.map((r) => Number(r.id) || 0)) + 1;
    const refugio = { id, ...perfil, activo: datos?.activo !== false };
    refugios.push(refugio);
    return refugio;
  });
}

export function editarRefugio(id, datos) {
  return guardarCambio((refugios) => {
    const refugio = refugios.find((r) => String(r.id) === String(id));
    if (!refugio) throw errorDatos(404, 'Refugio no encontrado.');
    const perfil = datosRefugio(datos, Boolean(refugio.responsable || datos?.responsable));
    if (refugios.some((r) => r !== refugio && String(r.email).toLowerCase() === perfil.email)) {
      throw errorDatos(409, 'Ya existe un refugio con ese correo.');
    }
    Object.assign(refugio, perfil);
    if (typeof datos?.activo === 'boolean') refugio.activo = datos.activo;
    return refugio;
  });
}
