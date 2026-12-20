// Responsable: Priscila Mansilla
//
// Las mismas validaciones que usa el frontend, pero del lado del servidor.
// Se repiten a propósito: el navegador valida para avisarle al usuario, y la
// API valida porque cualquiera puede mandarle datos sin pasar por la pantalla.

// Devuelven null si está bien, o el mensaje de error si está mal.

export function requerido(valor, nombre) {
  const vacio = valor === undefined || valor === null || String(valor).trim() === '';
  if (!vacio) return null;
  // "La contraseña es obligatoria", "El nombre es obligatorio".
  const femenino = /^(La|Una)\s/i.test(nombre);
  return `${nombre} es ${femenino ? 'obligatoria' : 'obligatorio'}`;
}

export function email(valor, nombre = 'El email') {
  if (!valor) return null;
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(valor).trim())
    ? null
    : `${nombre} no tiene un formato válido`;
}

export function longitudMinima(valor, minimo, nombre) {
  if (!valor) return null;
  return String(valor).length >= minimo
    ? null
    : `${nombre} tiene que tener al menos ${minimo} caracteres`;
}

export function numeroEntre(valor, minimo, maximo, nombre) {
  const numero = Number(valor);
  if (Number.isNaN(numero)) return `${nombre} tiene que ser un número`;
  return numero >= minimo && numero <= maximo
    ? null
    : `${nombre} tiene que estar entre ${minimo} y ${maximo}`;
}

export function unoDe(valor, permitidos, nombre) {
  if (valor === undefined || valor === null || valor === '') return null;
  return permitidos.includes(valor)
    ? null
    : `${nombre} tiene que ser uno de: ${permitidos.join(', ')}`;
}

// Recibe { campo: [reglas...] } y devuelve { campo: 'primer mensaje' } solo
// con los campos que fallaron. Objeto vacío = está todo bien.
export function validarFormulario(reglas) {
  const errores = {};
  for (const [campo, listaDeReglas] of Object.entries(reglas)) {
    for (const regla of listaDeReglas) {
      const mensaje = regla();
      if (mensaje) {
        errores[campo] = mensaje;
        break;
      }
    }
  }
  return errores;
}

// Junta los mensajes en una sola línea, que es como los devuelve la API.
export function primerError(errores) {
  const mensajes = Object.values(errores);
  return mensajes.length > 0 ? mensajes[0] : null;
}
