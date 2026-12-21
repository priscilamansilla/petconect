import * as refugiosService from './refugios.service.js';

function responderError(res, error) {
  return res.status(error.status ?? 500).json({
    error: error.status ? error.message : 'No se pudo completar la operación.',
  });
}

export async function listarRefugios(req, res) {
  try {
    return res.json(await refugiosService.listarRefugios());
  } catch (error) {
    return responderError(res, error);
  }
}

export async function crearRefugio(req, res) {
  try {
    return res.status(201).json(await refugiosService.crearRefugio(req.body));
  } catch (error) {
    return responderError(res, error);
  }
}

export async function editarRefugio(req, res) {
  try {
    return res.json(await refugiosService.editarRefugio(req.params.id, req.body));
  } catch (error) {
    return responderError(res, error);
  }
}
