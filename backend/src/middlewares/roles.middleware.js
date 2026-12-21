// Responsable: Priscila Mansilla
//
// Quién puede entrar a cada ruta (RN02). Va siempre después de requiereSesion,
// porque necesita req.usuario ya cargado.
//
//   router.get('/', requiereSesion, permitir(ROLES.ADMIN), controlador);

import { ROLES } from '../config/opciones.js';
import { sinPermiso } from '../utils/errores.js';

export function permitir(...rolesPermitidos) {
  return (req, res, next) => {
    if (!req.usuario) {
      return next(sinPermiso('No tenés permiso para hacer esto'));
    }

    if (!rolesPermitidos.includes(req.usuario.rol)) {
      return next(sinPermiso('Tu rol no tiene acceso a esta sección'));
    }

    next();
  };
}

// Atajos para no repetir el import de ROLES en cada archivo de rutas.
export const soloAdmin = permitir(ROLES.ADMIN);
export const soloRefugio = permitir(ROLES.REFUGIO, ROLES.ADMIN);
export const soloAdoptante = permitir(ROLES.ADOPTANTE, ROLES.ADMIN);

// El administrador puede todo; un refugio, solo lo suyo.
// Lo usan los módulos de mascotas y solicitudes.
export function puedeSobreRefugio(usuario, refugioId) {
  if (!usuario) return false;
  if (usuario.rol === ROLES.ADMIN) return true;
  return usuario.rol === ROLES.REFUGIO && usuario.refugioId === refugioId;
}
