// Responsable: Priscila Mansilla
//
// Reglas de negocio de mascotas y solicitudes, traídas tal cual del frontend
// (frontend/src/utils/reglas.js). Ahora mandan acá: la pantalla puede seguir
// usándolas para no ofrecer botones imposibles, pero quien decide si una
// transición vale es el servidor.

import { ESTADOS_MASCOTA, ESTADOS_SOLICITUD } from '../config/opciones.js';
import { numeroEntre, requerido, validarFormulario } from './validaciones.js';

const M = ESTADOS_MASCOTA;
const S = ESTADOS_SOLICITUD;

// RN08: a qué estados puede pasar una mascota desde cada estado.
export const TRANSICIONES_MASCOTA = {
  [M.DISPONIBLE]: [M.EN_PROCESO, M.ADOPTADA, M.INACTIVA],
  [M.EN_PROCESO]: [M.DISPONIBLE, M.ADOPTADA, M.INACTIVA],
  [M.ADOPTADA]: [], // estado final
  [M.INACTIVA]: [M.DISPONIBLE],
};

// RN13 y RN14: lo mismo para las solicitudes. Solo se aprueba desde
// "En evaluación", y Aprobada, Rechazada y Cancelada son estados finales.
export const TRANSICIONES_SOLICITUD = {
  [S.PENDIENTE]: [S.EN_EVALUACION, S.CANCELADA],
  [S.EN_EVALUACION]: [S.APROBADA, S.RECHAZADA, S.CANCELADA],
  [S.APROBADA]: [],
  [S.RECHAZADA]: [],
  [S.CANCELADA]: [],
};

export function transicionValidaMascota(desde, hacia) {
  return (TRANSICIONES_MASCOTA[desde] ?? []).includes(hacia);
}

export function transicionValidaSolicitud(desde, hacia) {
  return (TRANSICIONES_SOLICITUD[desde] ?? []).includes(hacia);
}

// RN05 y RN23: campos obligatorios de una publicación.
export function validarMascota(datos) {
  return validarFormulario({
    nombre: [() => requerido(datos.nombre, 'El nombre')],
    especie: [() => requerido(datos.especie, 'La especie')],
    edad: [
      () => requerido(datos.edad, 'La edad'),
      () => numeroEntre(datos.edad, 0, 30, 'La edad'),
    ],
    sexo: [() => requerido(datos.sexo, 'El sexo')],
    tamano: [() => requerido(datos.tamano, 'El tamaño')],
    descripcion: [() => requerido(datos.descripcion, 'La descripción')],
    ciudad: [() => requerido(datos.ciudad, 'La ubicación')],
  });
}

// Fecha de hoy como 'AAAA-MM-DD'. Se arma con la hora local a propósito:
// toISOString() usa UTC y acá, de noche, devolvería el día siguiente.
export function hoy() {
  const ahora = new Date();
  const mes = String(ahora.getMonth() + 1).padStart(2, '0');
  const dia = String(ahora.getDate()).padStart(2, '0');
  return `${ahora.getFullYear()}-${mes}-${dia}`;
}
