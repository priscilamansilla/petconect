import { Router } from 'express';
import { listarRefugios, crearRefugio, editarRefugio } from './refugios.controller.js';

const router = Router();

router.get('/', listarRefugios);
router.post('/', crearRefugio);
router.put('/:id', editarRefugio);

export default router;
