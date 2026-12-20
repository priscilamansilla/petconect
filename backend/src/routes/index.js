// Responsable: Priscila Mansilla
//
// Acá se cuelga cada módulo de la API. Todo vive debajo de /api.
//
// ANTO Y JUANA: cuando tengan sus rutas listas, descomenten las dos líneas
// que les tocan (el import de arriba y el router.use de abajo). No hace falta
// tocar nada más de este archivo.

import { Router } from 'express';

import authRoutes from '../modules/auth/auth.routes.js';
// import mascotasRoutes from '../modules/mascotas/mascotas.routes.js';      // Anto
// import solicitudesRoutes from '../modules/solicitudes/solicitudes.routes.js'; // Anto
// import usuariosRoutes from '../modules/usuarios/usuarios.routes.js';      // Juana
// import refugiosRoutes from '../modules/refugios/refugios.routes.js';      // Juana
// import favoritosRoutes from '../modules/favoritos/favoritos.routes.js';   // Juana

const router = Router();

// Para comprobar de un vistazo que la API está levantada.
router.get('/', (req, res) => {
  res.json({
    nombre: 'API de PETCONECT',
    version: '1.0.0',
    endpoints: ['/api/auth'],
  });
});

router.use('/auth', authRoutes);
// router.use('/mascotas', mascotasRoutes);        // Anto
// router.use('/solicitudes', solicitudesRoutes);  // Anto
// router.use('/usuarios', usuariosRoutes);        // Juana
// router.use('/refugios', refugiosRoutes);        // Juana
// router.use('/favoritos', favoritosRoutes);      // Juana

export default router;
