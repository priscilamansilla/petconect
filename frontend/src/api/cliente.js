// Responsable: Priscila Mansilla
//
// El único lugar del frontend que habla con la API. Todos los contextos
// pasan por acá, así el token, la dirección del servidor y el manejo de
// errores están escritos una sola vez.
//
// ANTO Y JUANA: para pedirle algo a la API usen esto:
//
//   import { api } from '../api/cliente';
//
//   const mascotas = await api.get('/mascotas');
//   const nueva    = await api.post('/mascotas', { nombre: 'Pupy', ... });
//   await api.patch(`/mascotas/${id}/estado`, { estado: 'Adoptada' });
//
// No hace falta que pongan el token: si hay sesión, se agrega solo.
// Si la API responde con error, estas funciones lanzan un ErrorApi con el
// mensaje que mandó el servidor, así que conviene envolverlas en try/catch.

// La dirección de la API. En desarrollo apunta a localhost; para la defensa
// o si lo subimos a algún lado, se cambia en frontend/.env sin tocar código.
const BASE = import.meta.env.VITE_API_URL || 'http://localhost:3000/api';

// OJO con este nombre: useEstadoGuardado borra, al cargar la página, toda
// clave que empiece con "petconect:" y no sea de la versión actual de los
// datos. Si el token se llamara "petconect:token" se borraría solo en cada
// recarga y la sesión no sobreviviría a un F5. Por eso va con guion.
const CLAVE_TOKEN = 'petconect-token';

export class ErrorApi extends Error {
  constructor(mensaje, estado) {
    super(mensaje);
    this.name = 'ErrorApi';
    this.estado = estado;
  }
}

// localStorage puede fallar (modo privado en algunos navegadores), así que
// cada acceso va envuelto.

export function obtenerToken() {
  try {
    return localStorage.getItem(CLAVE_TOKEN);
  } catch {
    return null;
  }
}

export function guardarToken(token) {
  try {
    localStorage.setItem(CLAVE_TOKEN, token);
  } catch {
    // Sin almacenamiento la sesión dura lo que dure la pestaña. No es un error.
  }
}

export function borrarToken() {
  try {
    localStorage.removeItem(CLAVE_TOKEN);
  } catch {
    // Nada que hacer.
  }
}

async function pedir(ruta, { metodo = 'GET', cuerpo } = {}) {
  const cabeceras = {};
  const token = obtenerToken();

  if (token) cabeceras.Authorization = `Bearer ${token}`;
  if (cuerpo !== undefined) cabeceras['Content-Type'] = 'application/json';

  let respuesta;
  try {
    respuesta = await fetch(`${BASE}${ruta}`, {
      method: metodo,
      headers: cabeceras,
      body: cuerpo === undefined ? undefined : JSON.stringify(cuerpo),
    });
  } catch {
    // Acá no llegamos al servidor: está apagado, o la dirección está mal.
    throw new ErrorApi(
      'No se pudo conectar con el servidor. Fijate que la API esté corriendo (npm start en la carpeta backend).',
      0,
    );
  }

  // 204 No Content: no hay cuerpo que leer.
  if (respuesta.status === 204) return null;

  let datos = null;
  try {
    datos = await respuesta.json();
  } catch {
    datos = null;
  }

  if (!respuesta.ok) {
    const mensaje = datos?.error || `Error ${respuesta.status} al llamar a ${ruta}`;
    throw new ErrorApi(mensaje, respuesta.status);
  }

  return datos;
}

export const api = {
  get: (ruta) => pedir(ruta),
  post: (ruta, cuerpo) => pedir(ruta, { metodo: 'POST', cuerpo }),
  put: (ruta, cuerpo) => pedir(ruta, { metodo: 'PUT', cuerpo }),
  patch: (ruta, cuerpo) => pedir(ruta, { metodo: 'PATCH', cuerpo }),
  borrar: (ruta) => pedir(ruta, { metodo: 'DELETE' }),
};

// Arma la parte de "?especie=Perro&ciudad=Moreno" de una URL, salteando los
// filtros vacíos. Lo usa el listado de mascotas (RN17).
export function comoConsulta(filtros = {}) {
  const partes = new URLSearchParams();
  for (const [clave, valor] of Object.entries(filtros)) {
    if (valor !== undefined && valor !== null && String(valor).trim() !== '') {
      partes.append(clave, valor);
    }
  }
  const texto = partes.toString();
  return texto ? `?${texto}` : '';
}
