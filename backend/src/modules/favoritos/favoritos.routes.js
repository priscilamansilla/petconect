import { Router } from 'express';
import {
  listarFavoritos,
  agregarFavorito,
  quitarFavorito,
} from './favoritos.controller.js';

const router = Router();

router.get('/', listarFavoritos);
router.post('/:mascotaId', agregarFavorito);
router.delete('/:mascotaId', quitarFavorito);

export default router;
