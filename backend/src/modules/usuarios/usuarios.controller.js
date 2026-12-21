import * as usuariosService from './usuarios.service.js';

function responderError(res, error) {
  return res.status(error.status ?? 500).json({
    error: error.status ? error.message : 'No se pudo completar la operación.',
  });
}

export async function listarUsuarios(req, res) {
  try {
    return res.json(await usuariosService.listarUsuarios());
  } catch (error) {
    return responderError(res, error);
  }
}

export async function crearUsuario(req, res) {
  try {
    const usuario = await usuariosService.crearUsuario(req.body);
    return res.status(201).json(usuario);
  } catch (error) {
    return responderError(res, error);
  }
}

export async function editarUsuario(req, res) {
  try {
    const usuario = await usuariosService.editarUsuario(req.params.id, req.body);
    return res.json(usuario);
  } catch (error) {
    return responderError(res, error);
  }
}
