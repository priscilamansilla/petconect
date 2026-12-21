// Responsable: Juana Romero

// GET    /api/favoritos              mis favoritos          adoptante
// POST   /api/favoritos/:mascotaId   marcar favorita        adoptante
// DELETE /api/favoritos/:mascotaId   desmarcar              adoptante
//
// RN18: los favoritos son de cada adoptante. No hay forma de pedir los de
// otra persona porque el usuario sale siempre del token, nunca de la URL.

import { Router } from 'express';

import { requiereSesion } from '../../middlewares/auth.middleware.js';
import { soloAdoptante } from '../../middlewares/roles.middleware.js';
import { atrapar } from '../../utils/errores.js';
import * as controlador from './favoritos.controller.js';

const router = Router();

router.use(requiereSesion, soloAdoptante);

router.get('/', atrapar(controlador.listar));
router.post('/:mascotaId', atrapar(controlador.agregar));
router.delete('/:mascotaId', atrapar(controlador.quitar));

export default router;
