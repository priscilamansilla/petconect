// Responsable: Juana Romero

// GET    /api/refugios       lista             pública
// GET    /api/refugios/:id   detalle           pública
// POST   /api/refugios       alta              administración
// PUT    /api/refugios/:id   edición y estado  administración
//
// Las dos primeras son públicas a propósito: el catálogo de mascotas muestra
// a qué refugio pertenece cada una, y eso se ve sin iniciar sesión. Las que
// modifican datos son solo de la administración (RN21).

import { Router } from 'express';

import { requiereSesion } from '../../middlewares/auth.middleware.js';
import { soloAdmin } from '../../middlewares/roles.middleware.js';
import { atrapar } from '../../utils/errores.js';
import * as controlador from './refugios.controller.js';

const router = Router();

router.get('/', atrapar(controlador.listar));
router.get('/:id', atrapar(controlador.obtener));
router.post('/', requiereSesion, soloAdmin, atrapar(controlador.crear));
router.put('/:id', requiereSesion, soloAdmin, atrapar(controlador.editar));

export default router;
