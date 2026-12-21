// Responsable: Juana Romero
//
// Gestión de cuentas desde el panel de administración (RN02, RN03, RN04).
// Las validaciones y los mensajes son los que escribió Juana; la lectura y la
// escritura pasaron a usar utils/storage.js para que todo el backend use la
// misma capa de datos, y los errores a utils/errores.js para que el middleware
// de errores los convierta en { "error": "mensaje" }.
//
// Ojo con la diferencia entre este módulo y auth.service.js:
//   - auth.service.js  -> lo que hace una persona con su propia cuenta.
//   - usuarios.service -> lo que hace la administración con las cuentas ajenas.
// Por eso acá sí se puede tocar el rol y el estado, y en el perfil no.

import bcrypt from 'bcryptjs';

import { CIUDADES, ROLES } from '../../config/opciones.js';
import { datosInvalidos, noEncontrado, sinPermiso } from '../../utils/errores.js';
import { escribir, leer, proximoId } from '../../utils/storage.js';
import {
  email as validarEmail,
  longitudMinima,
  primerError,
  requerido,
  unoDe,
  validarFormulario,
} from '../../utils/validaciones.js';

const ROLES_VALIDOS = Object.values(ROLES);

// La contraseña nunca sale del servidor, ni siquiera hasheada.
function sinPassword(usuario) {
  const { password, ...resto } = usuario;
  return resto;
}

function buscar(id) {
  const usuario = leer('usuarios').find((u) => String(u.id) === String(id));
  if (!usuario) throw noEncontrado('No encontramos ese usuario');
  return usuario;
}

// RN03: el email identifica la cuenta, así que no puede repetirse. Al editar
// se ignora la propia cuenta, porque conservar su email es lo normal.
function exigirEmailLibre(correo, idPropio = null) {
  const buscado = String(correo).trim().toLowerCase();
  const repetido = leer('usuarios').some(
    (u) => u.email.toLowerCase() === buscado && String(u.id) !== String(idPropio),
  );
  if (repetido) throw datosInvalidos('Ya existe una cuenta con ese email');
}

// Un usuario con rol "refugio" tiene que apuntar a un refugio que exista y
// esté activo; los otros roles no llevan refugio asociado.
function resolverRefugio(rol, refugioId) {
  if (rol !== ROLES.REFUGIO) return null;

  if (refugioId === undefined || refugioId === null || refugioId === '') {
    throw datosInvalidos('Seleccioná el refugio asociado a la cuenta');
  }
  const refugio = leer('refugios').find((r) => String(r.id) === String(refugioId));
  if (!refugio) throw noEncontrado('No encontramos ese refugio');
  if (!refugio.activo) throw datosInvalidos('Ese refugio está inactivo');
  return refugio.id;
}

// Validación de los campos comunes. La contraseña es obligatoria al crear y
// opcional al editar: el formulario la manda vacía cuando no se quiere cambiar.
function validarDatos(datos, { exigirPassword }) {
  const errores = validarFormulario({
    nombre: [() => requerido(datos.nombre, 'El nombre')],
    apellido: [() => requerido(datos.apellido, 'El apellido')],
    email: [
      () => requerido(datos.email, 'El email'),
      () => validarEmail(datos.email),
    ],
    password: exigirPassword
      ? [
          () => requerido(datos.password, 'La contraseña'),
          () => longitudMinima(datos.password, 4, 'La contraseña'),
        ]
      : [() => longitudMinima(datos.password, 4, 'La contraseña')],
    rol: [
      () => requerido(datos.rol, 'El rol'),
      () => unoDe(datos.rol, ROLES_VALIDOS, 'El rol'),
    ],
    ciudad: [() => unoDe(datos.ciudad, CIUDADES, 'La ubicación')],
  });

  const mensaje = primerError(errores);
  if (mensaje) throw datosInvalidos(mensaje);
}

function guardar(usuarioActualizado) {
  escribir(
    'usuarios',
    leer('usuarios').map((u) =>
      u.id === usuarioActualizado.id ? usuarioActualizado : u,
    ),
  );
  return sinPassword(usuarioActualizado);
}

// Evita que la administración se bloquee a sí misma dejando el sistema sin
// nadie que pueda entrar al panel.
function exigirQueNoSeaUnoMismo(administrador, id, accion) {
  if (String(administrador.id) === String(id)) {
    throw datosInvalidos(`No podés ${accion} tu propia cuenta`);
  }
}

export function listar() {
  return leer('usuarios').map(sinPassword);
}

export function obtener(id) {
  return sinPassword(buscar(id));
}

// RN03: alta desde el panel. A diferencia del registro público, acá sí se
// elige el rol, así que es la única forma de crear cuentas de refugio y de
// administración.
export function crear(datos) {
  validarDatos(datos, { exigirPassword: true });
  exigirEmailLibre(datos.email);

  const nuevo = {
    id: proximoId('usuarios'),
    nombre: String(datos.nombre).trim(),
    apellido: String(datos.apellido).trim(),
    email: String(datos.email).trim(),
    password: bcrypt.hashSync(String(datos.password), 10),
    ciudad: datos.ciudad || '',
    rol: datos.rol,
    activo: datos.activo === undefined ? true : Boolean(datos.activo),
    refugioId: resolverRefugio(datos.rol, datos.refugioId),
    preferencias: datos.preferencias || null,
  };

  escribir('usuarios', [...leer('usuarios'), nuevo]);
  return sinPassword(nuevo);
}

// RN03: edición completa de una cuenta. La contraseña se cambia solo si viene
// con contenido; si llega vacía se conserva la que ya tenía.
export function editar(id, datos) {
  const usuario = buscar(id);
  validarDatos(datos, { exigirPassword: false });
  exigirEmailLibre(datos.email, usuario.id);

  const password = String(datos.password ?? '').trim()
    ? bcrypt.hashSync(String(datos.password), 10)
    : usuario.password;

  return guardar({
    ...usuario,
    nombre: String(datos.nombre).trim(),
    apellido: String(datos.apellido).trim(),
    email: String(datos.email).trim(),
    ciudad: datos.ciudad ?? usuario.ciudad,
    rol: datos.rol,
    refugioId: resolverRefugio(datos.rol, datos.refugioId),
    activo: datos.activo === undefined ? usuario.activo : Boolean(datos.activo),
    password,
  });
}

// RN04: desactivar en lugar de borrar. Una cuenta inactiva no puede iniciar
// sesión y, si ya tenía el token abierto, el middleware de sesión la corta.
export function cambiarEstado(administrador, id, activo) {
  if (typeof activo !== 'boolean') {
    throw datosInvalidos('Indicá si la cuenta queda activa o inactiva');
  }
  exigirQueNoSeaUnoMismo(administrador, id, 'desactivar');
  return guardar({ ...buscar(id), activo });
}

// RN02 y RN03: cambio de rol. Si pasa a refugio hay que decir cuál; si sale
// de refugio, el vínculo se borra solo.
export function cambiarRol(administrador, id, rol, refugioId) {
  const mensaje = primerError(
    validarFormulario({
      rol: [
        () => requerido(rol, 'El rol'),
        () => unoDe(rol, ROLES_VALIDOS, 'El rol'),
      ],
    }),
  );
  if (mensaje) throw datosInvalidos(mensaje);

  exigirQueNoSeaUnoMismo(administrador, id, 'cambiarle el rol a');
  return guardar({ ...buscar(id), rol, refugioId: resolverRefugio(rol, refugioId) });
}

// Misma regla que con las mascotas (RN09): si la cuenta tiene historial no se
// borra, se desactiva, así las solicitudes no quedan apuntando a un usuario
// que ya no existe. Una cuenta sin historial sí se elimina de verdad.
export function eliminar(administrador, id) {
  const usuario = buscar(id);
  exigirQueNoSeaUnoMismo(administrador, id, 'eliminar');

  const tieneSolicitudes = leer('solicitudes').some(
    (s) => s.adoptanteId === usuario.id,
  );
  if (tieneSolicitudes) {
    return {
      desactivado: true,
      usuario: guardar({ ...usuario, activo: false }),
    };
  }

  escribir('usuarios', leer('usuarios').filter((u) => u.id !== usuario.id));
  // Que no queden favoritos de una cuenta que ya no existe.
  escribir('favoritos', leer('favoritos').filter((f) => f.usuarioId !== usuario.id));
  return { desactivado: false };
}
