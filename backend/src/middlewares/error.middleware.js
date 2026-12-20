// Responsable: Priscila Mansilla
//
// El último eslabón: convierte cualquier error en la respuesta
// { "error": "mensaje" }, que es el formato que espera el frontend.

import { ErrorHttp } from '../utils/errores.js';

// Ruta que no existe.
export function rutaNoEncontrada(req, res) {
  res.status(404).json({ error: `No existe el endpoint ${req.method} ${req.originalUrl}` });
}

// Tiene que tener los cuatro parámetros: así Express lo reconoce como
// manejador de errores.
// eslint-disable-next-line no-unused-vars
export function manejadorDeErrores(error, req, res, next) {
  if (error instanceof ErrorHttp) {
    return res.status(error.estado).json({ error: error.message });
  }

  // JSON mal formado en el cuerpo de la petición.
  if (error instanceof SyntaxError && 'body' in error) {
    return res.status(400).json({ error: 'El cuerpo de la petición no es JSON válido' });
  }

  // Cualquier otra cosa es un error nuestro: queda en la consola del servidor
  // y al cliente le llega un mensaje genérico.
  console.error('[error no previsto]', error);
  res.status(500).json({ error: 'Error interno del servidor' });
}
