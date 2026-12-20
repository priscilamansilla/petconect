// Responsable: Priscila Mansilla
//
// Registro, login y perfil. Acá está la lógica; el controlador solo traduce
// entre HTTP y estas funciones.

import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';

import { DURACION_TOKEN, SECRETO_JWT } from '../../config/env.js';
import { ROLES } from '../../config/opciones.js';
import { datosInvalidos, noAutenticado, noEncontrado } from '../../utils/errores.js';
import { escribir, leer, proximoId } from '../../utils/storage.js';
import {
  email as validarEmail,
  longitudMinima,
  primerError,
  requerido,
  validarFormulario,
} from '../../utils/validaciones.js';

// La contraseña nunca sale del servidor, ni siquiera hasheada.
function sinPassword(usuario) {
  const { password, ...resto } = usuario;
  return resto;
}

function firmarToken(usuario) {
  // El token lleva el id y el rol. El rol va solo para que el frontend sepa
  // qué mostrar: para decidir permisos, el servidor vuelve a leer el usuario
  // guardado en cada petición.
  return jwt.sign({ id: usuario.id, rol: usuario.rol }, SECRETO_JWT, {
    expiresIn: DURACION_TOKEN,
  });
}

function buscarPorEmail(correo) {
  const buscado = String(correo || '').trim().toLowerCase();
  return leer('usuarios').find((u) => u.email.toLowerCase() === buscado) || null;
}

// RN01: alta de usuario. Se registra siempre como adoptante; las cuentas de
// refugio y de administrador las crea el administrador desde su panel.
export function registrar(datos) {
  const errores = validarFormulario({
    nombre: [() => requerido(datos.nombre, 'El nombre')],
    apellido: [() => requerido(datos.apellido, 'El apellido')],
    email: [
      () => requerido(datos.email, 'El email'),
      () => validarEmail(datos.email),
    ],
    password: [
      () => requerido(datos.password, 'La contraseña'),
      () => longitudMinima(datos.password, 4, 'La contraseña'),
    ],
  });

  const mensaje = primerError(errores);
  if (mensaje) throw datosInvalidos(mensaje);

  // RN03: no puede haber dos cuentas con el mismo email.
  if (buscarPorEmail(datos.email)) {
    throw datosInvalidos('Ya existe una cuenta con ese email');
  }

  const usuarios = leer('usuarios');
  const nuevo = {
    id: proximoId('usuarios'),
    nombre: String(datos.nombre).trim(),
    apellido: String(datos.apellido).trim(),
    email: String(datos.email).trim(),
    password: bcrypt.hashSync(String(datos.password), 10),
    ciudad: datos.ciudad || '',
    rol: ROLES.ADOPTANTE,
    activo: true,
    refugioId: null,
    preferencias: datos.preferencias || null,
  };

  usuarios.push(nuevo);
  escribir('usuarios', usuarios);

  return { token: firmarToken(nuevo), usuario: sinPassword(nuevo) };
}

export function iniciarSesion(correo, contrasena) {
  const usuario = buscarPorEmail(correo);

  // El mismo mensaje para email inexistente y para contraseña equivocada: si
  // fueran distintos, cualquiera podría averiguar qué emails están
  // registrados probando uno por uno.
  if (!usuario || !bcrypt.compareSync(String(contrasena || ''), usuario.password)) {
    throw noAutenticado('El email o la contraseña no son correctos');
  }

  // RN04: una cuenta desactivada no puede iniciar sesión.
  if (!usuario.activo) {
    throw noAutenticado('Tu cuenta está desactivada. Comunicate con el administrador.');
  }

  return { token: firmarToken(usuario), usuario: sinPassword(usuario) };
}

export function perfilDe(id) {
  const usuario = leer('usuarios').find((u) => u.id === Number(id));
  if (!usuario) throw noEncontrado('No se encontró el usuario');
  return sinPassword(usuario);
}

// RN06: el usuario edita sus propios datos. El rol, el estado y el refugio no
// se tocan desde acá, aunque vengan en el cuerpo de la petición.
export function actualizarPerfil(id, cambios) {
  const usuarios = leer('usuarios');
  const posicion = usuarios.findIndex((u) => u.id === Number(id));
  if (posicion === -1) throw noEncontrado('No se encontró el usuario');

  if (cambios.email !== undefined) {
    const mensaje = validarEmail(cambios.email) || requerido(cambios.email, 'El email');
    if (mensaje) throw datosInvalidos(mensaje);

    const otro = buscarPorEmail(cambios.email);
    if (otro && otro.id !== Number(id)) {
      throw datosInvalidos('Ya existe otra cuenta con ese email');
    }
  }

  const actual = usuarios[posicion];
  const actualizado = {
    ...actual,
    nombre: cambios.nombre?.trim() || actual.nombre,
    apellido: cambios.apellido?.trim() || actual.apellido,
    email: cambios.email?.trim() || actual.email,
    ciudad: cambios.ciudad ?? actual.ciudad,
    preferencias: cambios.preferencias ?? actual.preferencias,
  };

  // La contraseña solo cambia si mandan una nueva.
  if (cambios.password) {
    const mensaje = longitudMinima(cambios.password, 4, 'La contraseña');
    if (mensaje) throw datosInvalidos(mensaje);
    actualizado.password = bcrypt.hashSync(String(cambios.password), 10);
  }

  usuarios[posicion] = actualizado;
  escribir('usuarios', usuarios);

  return sinPassword(actualizado);
}
