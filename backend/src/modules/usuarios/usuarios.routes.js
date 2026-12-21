import { Router } from 'express';
import {
  listarUsuarios,
  crearUsuario,
  editarUsuario,
} from './usuarios.controller.js';

const router = Router();

router.get('/', listarUsuarios);
router.post('/', crearUsuario);
router.put('/:id', editarUsuario);

export default router;
