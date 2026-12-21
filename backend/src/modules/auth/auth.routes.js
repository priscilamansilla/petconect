// Responsable: Priscila Mansilla
//
// POST   /api/auth/registro   crear cuenta         pública
// POST   /api/auth/login      iniciar sesión       pública
// GET    /api/auth/yo         usuario de la sesión requiere token
// PUT    /api/auth/perfil     editar mis datos     requiere token

import { Router } from 'express';

import { requiereSesion } from '../../middlewares/auth.middleware.js';
import { atrapar } from '../../utils/errores.js';
import * as controlador from './auth.controller.js';

const router = Router();

router.post('/registro', atrapar(controlador.registrar));
router.post('/login', atrapar(controlador.iniciarSesion));
router.get('/yo', requiereSesion, atrapar(controlador.yo));
router.put('/perfil', requiereSesion, atrapar(controlador.actualizarPerfil));

export default router;
