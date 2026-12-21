// Responsable: Juana Romero
//
// Refugios (RN21, RN23, RN24). Las validaciones y los mensajes son los que
// escribió Juana; la lectura y la escritura pasaron a utils/storage.js y los
// errores a utils/errores.js, para que todo el backend funcione igual.

import { CIUDADES } from '../../config/opciones.js';
import { datosInvalidos, noEncontrado } from '../../utils/errores.js';
import { escribir, leer, proximoId } from '../../utils/storage.js';
import {
  email as validarEmail,
  primerError,
  requerido,
  unoDe,
  validarFormulario,
} from '../../utils/validaciones.js';

function buscar(id) {
  const refugio = leer('refugios').find((r) => String(r.id) === String(id));
  if (!refugio) throw noEncontrado('No encontramos ese refugio');
  return refugio;
}

// RN21: el correo identifica al refugio, así que no puede repetirse.
function exigirEmailLibre(correo, idPropio = null) {
  const buscado = String(correo).trim().toLowerCase();
  const repetido = leer('refugios').some(
    (r) => String(r.email).toLowerCase() === buscado && String(r.id) !== String(idPropio),
  );
  if (repetido) throw datosInvalidos('Ya existe un refugio con ese correo');
}

// RN23: campos obligatorios y formato del correo.
function limpiarYValidar(datos) {
  const errores = validarFormulario({
    nombre: [() => requerido(datos.nombre, 'El nombre')],
    // El responsable no es obligatorio: los refugios cargados no lo tienen y
    // el panel lo deduce de la cuenta de usuario asociada al refugio.
    email: [
      () => requerido(datos.email, 'El correo'),
      () => validarEmail(datos.email, 'El correo'),
    ],
    telefono: [() => requerido(datos.telefono, 'El teléfono')],
    ciudad: [
      () => requerido(datos.ciudad, 'La ubicación'),
      () => unoDe(datos.ciudad, CIUDADES, 'La ubicación'),
    ],
    descripcion: [() => requerido(datos.descripcion, 'La descripción')],
  });

  const mensaje = primerError(errores);
  if (mensaje) throw datosInvalidos(mensaje);

  return {
    nombre: String(datos.nombre).trim(),
    responsable: String(datos.responsable ?? '').trim(),
    email: String(datos.email).trim(),
    telefono: String(datos.telefono).trim(),
    ciudad: datos.ciudad,
    descripcion: String(datos.descripcion).trim(),
  };
}

// La lista es pública: el catálogo muestra de qué refugio es cada mascota sin
// necesidad de iniciar sesión.
export function listar() {
  return leer('refugios');
}

export function obtener(id) {
  return buscar(id);
}

export function crear(datos) {
  const limpio = limpiarYValidar(datos);
  exigirEmailLibre(limpio.email);

  const nuevo = {
    id: proximoId('refugios'),
    ...limpio,
    activo: datos.activo === undefined ? true : Boolean(datos.activo),
  };

  escribir('refugios', [...leer('refugios'), nuevo]);
  return nuevo;
}

// RN24: al desactivar un refugio se conservan sus mascotas y el historial de
// solicitudes. Lo único que cambia es que deja de poder recibir cuentas nuevas
// (lo controla el módulo de usuarios al asociar una cuenta a un refugio).
export function editar(id, datos) {
  const refugio = buscar(id);
  const limpio = limpiarYValidar(datos);
  exigirEmailLibre(limpio.email, refugio.id);

  const actualizado = {
    ...refugio,
    ...limpio,
    activo: datos.activo === undefined ? refugio.activo : Boolean(datos.activo),
  };

  escribir(
    'refugios',
    leer('refugios').map((r) => (r.id === refugio.id ? actualizado : r)),
  );
  return actualizado;
}
