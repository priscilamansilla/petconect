// Responsable: Priscila Mansilla
//
// Lee el token que viene en el encabezado Authorization y deja el usuario en
// req.usuario para que lo usen los controladores.
//
//   Authorization: Bearer <token>
//
// Esto es lo que pide la consigna cuando habla de proteger los endpoints
// restringidos con un token de acceso.

import jwt from 'jsonwebtoken';

import { SECRETO_JWT } from '../config/env.js';
import { noAutenticado } from '../utils/errores.js';
import { leer } from '../utils/storage.js';

function tokenDeLaPeticion(req) {
  const cabecera = req.headers.authorization || '';
  if (!cabecera.startsWith('Bearer ')) return null;
  const token = cabecera.slice(7).trim();
  return token || null;
}

// Devuelve el usuario del token, o null si no hay token válido.
// No corta la petición: lo usan las rutas que funcionan con y sin sesión.
function usuarioDelToken(req) {
  const token = tokenDeLaPeticion(req);
  if (!token) return null;

  let contenido;
  try {
    contenido = jwt.verify(token, SECRETO_JWT);
  } catch {
    // Token inválido o vencido: lo tratamos igual que no tener token.
    return null;
  }

  // El token solo guarda el id. Los datos se leen de los usuarios guardados,
  // así un cambio de rol o una baja tienen efecto en la petición siguiente
  // sin esperar a que venza el token.
  const usuario = leer('usuarios').find((u) => u.id === contenido.id);
  if (!usuario) return null;

  const { password, ...sinPassword } = usuario;
  return sinPassword;
}

// Para rutas públicas que muestran algo distinto si hay sesión.
export function sesionOpcional(req, res, next) {
  req.usuario = usuarioDelToken(req);
  next();
}

// Para rutas privadas: sin sesión válida, no pasa.
export function requiereSesion(req, res, next) {
  const usuario = usuarioDelToken(req);

  if (!usuario) {
    return next(noAutenticado('Necesitás iniciar sesión para hacer esto'));
  }

  // RN04: una cuenta desactivada no puede operar aunque tenga un token que
  // todavía no venció.
  if (!usuario.activo) {
    return next(noAutenticado('Tu cuenta está desactivada'));
  }

  req.usuario = usuario;
  next();
}
