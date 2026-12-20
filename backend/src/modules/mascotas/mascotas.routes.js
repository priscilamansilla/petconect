// Responsable: Antonella Capello

// GET    /api/mascotas              lista con filtros          pública
// GET    /api/mascotas/:id          detalle                    pública
// POST   /api/mascotas              publicar                   refugio, admin
// PUT    /api/mascotas/:id          editar                     su refugio, admin
// PATCH  /api/mascotas/:id/estado   cambiar estado             su refugio, admin
// DELETE /api/mascotas/:id          eliminar o desactivar      su refugio, admin

import { Router } from 'express';

import { requiereSesion } from '../../middlewares/auth.middleware.js';
import { soloRefugio } from '../../middlewares/roles.middleware.js';
import { atrapar } from '../../utils/errores.js';
import * as controlador from './mascotas.controller.js';

const router = Router();

router.get('/', atrapar(controlador.listar));
router.get('/:id', atrapar(controlador.obtener));
router.post('/', requiereSesion, soloRefugio, atrapar(controlador.crear));
router.put('/:id', requiereSesion, soloRefugio, atrapar(controlador.editar));
router.patch('/:id/estado', requiereSesion, soloRefugio, atrapar(controlador.cambiarEstado));
router.delete('/:id', requiereSesion, soloRefugio, atrapar(controlador.eliminar));

export default router;
