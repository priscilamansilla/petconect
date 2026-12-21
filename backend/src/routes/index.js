// Responsable: Priscila Mansilla
//
// Acá se cuelga cada módulo de la API. Todo vive debajo de /api.
//
// Cada módulo es independiente: sus rutas deciden qué pide token y qué rol
// hace falta. Acá solo se arma el árbol de direcciones de la API.

import { Router } from 'express';

import authRoutes from '../modules/auth/auth.routes.js';
import mascotasRoutes from '../modules/mascotas/mascotas.routes.js';      // Anto
import solicitudesRoutes from '../modules/solicitudes/solicitudes.routes.js'; // Anto
import usuariosRoutes from '../modules/usuarios/usuarios.routes.js';      // Juana
import refugiosRoutes from '../modules/refugios/refugios.routes.js';      // Juana
import favoritosRoutes from '../modules/favoritos/favoritos.routes.js';   // Juana

const router = Router();

// Para comprobar de un vistazo que la API está levantada.
router.get('/', (req, res) => {
  res.json({
    nombre: 'API de PETCONECT',
    version: '1.0.0',
    endpoints: [
      '/api/auth',
      '/api/mascotas',
      '/api/solicitudes',
      '/api/usuarios',
      '/api/refugios',
      '/api/favoritos',
    ],
  });
});

router.use('/auth', authRoutes);
router.use('/mascotas', mascotasRoutes);        // Anto
router.use('/solicitudes', solicitudesRoutes);  // Anto
router.use('/usuarios', usuariosRoutes);        // Juana
router.use('/refugios', refugiosRoutes);        // Juana
router.use('/favoritos', favoritosRoutes);      // Juana

export default router;
