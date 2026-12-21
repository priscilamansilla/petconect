// Responsable: Antonella Capello

import * as servicio from './mascotas.service.js';

export function listar(req, res) {
  res.json(servicio.listar(req.query));
}

export function obtener(req, res) {
  res.json(servicio.obtener(req.params.id));
}

export function crear(req, res) {
  res.status(201).json(servicio.crear(req.usuario, req.body || {}));
}

export function editar(req, res) {
  res.json(servicio.editar(req.usuario, req.params.id, req.body || {}));
}

export function cambiarEstado(req, res) {
  res.json(servicio.cambiarEstado(req.usuario, req.params.id, (req.body || {}).estado));
}

export function eliminar(req, res) {
  res.json(servicio.eliminar(req.usuario, req.params.id));
}
