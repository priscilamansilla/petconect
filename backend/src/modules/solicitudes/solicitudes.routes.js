// Responsable: Antonella Capello


// GET    /api/solicitudes              las que me corresponden    requiere token
// POST   /api/solicitudes              pedir una adopción         adoptante
// PATCH  /api/solicitudes/:id/estado   cambiar el estado          requiere token
//
// En el PATCH no se restringe el rol en la ruta: lo decide el servicio, porque
// un adoptante puede cancelar la suya y un refugio puede evaluar, rechazar o
// aprobar las de sus mascotas.

import { Router } from 'express';

import { requiereSesion } from '../../middlewares/auth.middleware.js';
import { permitir } from '../../middlewares/roles.middleware.js';
import { ROLES } from '../../config/opciones.js';
import { atrapar } from '../../utils/errores.js';
import * as controlador from './solicitudes.controller.js';

const router = Router();

router.get('/', requiereSesion, atrapar(controlador.listar));
router.post('/', requiereSesion, permitir(ROLES.ADOPTANTE), atrapar(controlador.crear));
router.patch('/:id/estado', requiereSesion, atrapar(controlador.cambiarEstado));

export default router;
