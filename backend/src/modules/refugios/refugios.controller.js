// Responsable: Juana Romero

import * as servicio from './refugios.service.js';

export function listar(req, res) {
  res.json(servicio.listar());
}

export function obtener(req, res) {
  res.json(servicio.obtener(req.params.id));
}

export function crear(req, res) {
  res.status(201).json(servicio.crear(req.body || {}));
}

export function editar(req, res) {
  res.json(servicio.editar(req.params.id, req.body || {}));
}
