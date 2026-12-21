// Responsable: Juana Romero
//
// OJO: el usuario sale de req.usuario, que es lo que deja el middleware de
// sesión al validar el token. (Antes acá decía req.user, que no lo define
// nadie, así que el id siempre llegaba vacío y todas las llamadas fallaban.)

import * as servicio from './favoritos.service.js';

export function listar(req, res) {
  res.json(servicio.listar(req.usuario.id));
}

export function agregar(req, res) {
  res.status(201).json(servicio.agregar(req.usuario.id, req.params.mascotaId));
}

export function quitar(req, res) {
  res.json(servicio.quitar(req.usuario.id, req.params.mascotaId));
}
