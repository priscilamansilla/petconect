// Responsable: Antonella Capello

import * as servicio from './solicitudes.service.js';

export function listar(req, res) {
  res.json(servicio.listar(req.usuario));
}

export function crear(req, res) {
  res.status(201).json(servicio.crear(req.usuario, req.body || {}));
}

export function cambiarEstado(req, res) {
  const { estado, motivo } = req.body || {};
  res.json(servicio.cambiarEstado(req.usuario, req.params.id, estado, motivo));
}
