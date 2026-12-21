// Responsable: Juana Romero

// GET    /api/usuarios             lista de cuentas         administración
// GET    /api/usuarios/:id         detalle de una cuenta    administración
// POST   /api/usuarios             alta con rol             administración
// PUT    /api/usuarios/:id         edición completa         administración
// PATCH  /api/usuarios/:id/estado  activar o desactivar     administración
// PATCH  /api/usuarios/:id/rol     cambiar el rol           administración
// DELETE /api/usuarios/:id         eliminar o desactivar    administración
//
// RN02: todo este módulo es solo para la administración. Nadie más puede ver
// ni tocar las cuentas ajenas; cada persona edita la suya por /api/auth/perfil.
//
// requiereSesion valida el token y carga req.usuario; soloAdmin comprueba el
// rol. Van en ese orden porque soloAdmin necesita req.usuario ya cargado.

import { Router } from 'express';

import { requiereSesion } from '../../middlewares/auth.middleware.js';
import { soloAdmin } from '../../middlewares/roles.middleware.js';
import { atrapar } from '../../utils/errores.js';
import * as controlador from './usuarios.controller.js';

const router = Router();

// En vez de repetir los dos middlewares en cada línea, se aplican a todo el
// módulo de una vez.
router.use(requiereSesion, soloAdmin);

router.get('/', atrapar(controlador.listar));
router.get('/:id', atrapar(controlador.obtener));
router.post('/', atrapar(controlador.crear));
router.put('/:id', atrapar(controlador.editar));
router.patch('/:id/estado', atrapar(controlador.cambiarEstado));
router.patch('/:id/rol', atrapar(controlador.cambiarRol));
router.delete('/:id', atrapar(controlador.eliminar));

export default router;
