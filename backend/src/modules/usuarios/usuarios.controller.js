// Responsable: Juana Romero
//
// El controlador solo traduce entre HTTP y el servicio. Los try/catch que
// había acá se sacaron: ahora las rutas envuelven cada handler con atrapar(),
// que manda el error al middleware de errores. Así todos los módulos de la
// API responden los errores con el mismo formato.

import * as servicio from './usuarios.service.js';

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

// req.usuario es la cuenta de quien pide el cambio: el servicio la necesita
// para no dejar que la administración se desactive o se borre a sí misma.
export function cambiarEstado(req, res) {
  const { activo } = req.body || {};
  res.json(servicio.cambiarEstado(req.usuario, req.params.id, activo));
}

export function cambiarRol(req, res) {
  const { rol, refugioId } = req.body || {};
  res.json(servicio.cambiarRol(req.usuario, req.params.id, rol, refugioId));
}

export function eliminar(req, res) {
  res.json(servicio.eliminar(req.usuario, req.params.id));
}
