// Responsable: Priscila Mansilla
//
// Un error con código HTTP. Los módulos lanzan ErrorHttp y el middleware de
// errores lo convierte en la respuesta { "error": "..." }, así ningún
// controlador tiene que armar la respuesta de error a mano.

export class ErrorHttp extends Error {
  constructor(estado, mensaje) {
    super(mensaje);
    this.estado = estado;
  }
}

// Faltan datos o vienen mal.
export const datosInvalidos = (mensaje) => new ErrorHttp(400, mensaje);

// No hay sesión, o el token no sirve.
export const noAutenticado = (mensaje = 'Necesitás iniciar sesión') =>
  new ErrorHttp(401, mensaje);

// Hay sesión, pero ese usuario no puede hacer eso.
export const sinPermiso = (mensaje = 'No tenés permiso para hacer esto') =>
  new ErrorHttp(403, mensaje);

// El recurso no existe.
export const noEncontrado = (mensaje = 'No se encontró lo que buscabas') =>
  new ErrorHttp(404, mensaje);

// Envuelve un controlador async para que, si lanza, el error llegue al
// middleware de errores en vez de quedar como promesa rechazada.
export function atrapar(controlador) {
  return (req, res, next) => Promise.resolve(controlador(req, res, next)).catch(next);
}
