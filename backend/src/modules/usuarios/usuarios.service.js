import { readFile, writeFile } from 'node:fs/promises';

const archivo = new URL('../../data/usuarios.json', import.meta.url);
let escritura = Promise.resolve();

function errorDatos(status, mensaje) {
  return Object.assign(new Error(mensaje), { status });
}

async function leerUsuarios() {
  let contenido;
  try {
    contenido = await readFile(archivo, 'utf8');
  } catch (error) {
    if (error.code === 'ENOENT') return [];
    throw error;
  }
  const usuarios = contenido.trim() ? JSON.parse(contenido) : [];
  if (!Array.isArray(usuarios)) throw new Error('El archivo de usuarios no contiene una lista.');
  return usuarios;
}

function datosPerfil(datos) {
  const nombre = String(datos?.nombre ?? '').trim();
  const apellido = String(datos?.apellido ?? '').trim();
  const email = String(datos?.email ?? '').trim().toLowerCase();
  const ciudad = String(datos?.ciudad ?? '').trim();
  if (!nombre || !apellido || !email || !ciudad) {
    throw errorDatos(400, 'Completá nombre, apellido, correo y ciudad.');
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw errorDatos(400, 'El correo electrónico no es válido.');
  }
  return { nombre, apellido, email, ciudad };
}

function perfilPublico({ id, nombre, apellido, email, ciudad, preferencias }) {
  return { id, nombre, apellido, email, ciudad, preferencias: preferencias ?? null };
}

function guardarCambio(operacion) {
  const resultado = escritura.then(async () => {
    const usuarios = await leerUsuarios();
    const respuesta = operacion(usuarios);
    await writeFile(archivo, JSON.stringify(usuarios, null, 2) + '\n', 'utf8');
    return perfilPublico(respuesta);
  });
  escritura = resultado.catch(() => {});
  return resultado;
}

export async function listarUsuarios() {
  await escritura;
  return (await leerUsuarios()).map(perfilPublico);
}

export function crearUsuario(datos) {
  return guardarCambio((usuarios) => {
    const perfil = datosPerfil(datos);
    if (usuarios.some((u) => String(u.email).toLowerCase() === perfil.email)) {
      throw errorDatos(409, 'Ya existe un usuario con ese correo.');
    }
    const id = Math.max(0, ...usuarios.map((u) => Number(u.id) || 0)) + 1;
    const usuario = { id, ...perfil, preferencias: null };
    usuarios.push(usuario);
    return usuario;
  });
}

export function editarUsuario(id, datos) {
  return guardarCambio((usuarios) => {
    const usuario = usuarios.find((u) => String(u.id) === String(id));
    if (!usuario) throw errorDatos(404, 'Usuario no encontrado.');
    const perfil = datosPerfil(datos);
    if (usuarios.some((u) => u !== usuario && String(u.email).toLowerCase() === perfil.email)) {
      throw errorDatos(409, 'Ya existe un usuario con ese correo.');
    }
    Object.assign(usuario, perfil);
    return usuario;
  });
}
