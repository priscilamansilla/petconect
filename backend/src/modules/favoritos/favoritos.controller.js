import * as favoritosService from './favoritos.service.js';

function responderError(res, error) {
  return res.status(error.status ?? 500).json({
    error: error.status ? error.message : 'No se pudo completar la operación.',
  });
}

export async function listarFavoritos(req, res) {
  try {
    return res.json(await favoritosService.listarFavoritos(req.user?.id));
  } catch (error) {
    return responderError(res, error);
  }
}

export async function agregarFavorito(req, res) {
  try {
    const favorito = await favoritosService.agregarFavorito(req.user?.id, req.params.mascotaId);
    return res.status(201).json(favorito);
  } catch (error) {
    return responderError(res, error);
  }
}

export async function quitarFavorito(req, res) {
  try {
    return res.json(await favoritosService.quitarFavorito(req.user?.id, req.params.mascotaId));
  } catch (error) {
    return responderError(res, error);
  }
}
