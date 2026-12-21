// Responsable: Priscila Mansilla

import * as servicio from './auth.service.js';

export function registrar(req, res) {
  const resultado = servicio.registrar(req.body || {});
  res.status(201).json(resultado);
}

export function iniciarSesion(req, res) {
  const { email, password } = req.body || {};
  res.json(servicio.iniciarSesion(email, password));
}

// Devuelve el usuario de la sesión actual. El frontend lo llama al abrir la
// página para saber si el token guardado sigue sirviendo.
export function yo(req, res) {
  res.json({ usuario: req.usuario });
}

export function actualizarPerfil(req, res) {
  res.json({ usuario: servicio.actualizarPerfil(req.usuario.id, req.body || {}) });
}
