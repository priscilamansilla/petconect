// Responsable: Antonella Capello

// Lógica de solicitudes de adopción: quién puede hacer cada cosa, qué cambios
// de estado valen y qué efectos tienen sobre la mascota.

import { ESTADOS_MASCOTA, ESTADOS_SOLICITUD, ROLES } from '../../config/opciones.js';
import { puedeSobreRefugio } from '../../middlewares/roles.middleware.js';
import { datosInvalidos, noEncontrado, sinPermiso } from '../../utils/errores.js';
import {
  hoy,
  transicionValidaMascota,
  transicionValidaSolicitud,
} from '../../utils/reglas.js';
import { buscarPorId, escribir, leer, proximoId } from '../../utils/storage.js';
import { requerido } from '../../utils/validaciones.js';

const ESTADOS_ACTIVOS = [ESTADOS_SOLICITUD.PENDIENTE, ESTADOS_SOLICITUD.EN_EVALUACION];

// RN22: cada paso del historial guarda estado, fecha, usuario y motivo.
function paso(estado, usuarioId, motivo) {
  return { estado, fecha: hoy(), usuarioId, motivo };
}

// Motivo que queda en el historial cuando quien hace el cambio no escribe uno.
function motivoPorDefecto(estado, usuario) {
  const admin = usuario.rol === ROLES.ADMIN;
  if (estado === ESTADOS_SOLICITUD.EN_EVALUACION) {
    return admin
      ? 'La administración pasó la solicitud a evaluación.'
      : 'El refugio tomó la solicitud para evaluarla.';
  }
  if (estado === ESTADOS_SOLICITUD.CANCELADA) {
    if (admin) return 'La administración canceló la solicitud.';
    return usuario.rol === ROLES.ADOPTANTE
      ? 'El adoptante canceló la solicitud.'
      : 'El refugio canceló la solicitud.';
  }
  if (estado === ESTADOS_SOLICITUD.APROBADA) {
    return admin
      ? 'La administración aprobó la solicitud. La adopción se confirmó.'
      : 'El refugio aprobó la solicitud. La adopción se confirmó.';
  }
  return 'Se actualizó el estado de la solicitud.';
}

// Agrega a cada solicitud el nombre del adoptante y el de quien hizo cada paso
// del historial. Hace falta porque un refugio no puede pedir /usuarios (es
// solo para el administrador) y la pantalla tiene que mostrar esos nombres.
function presentar(solicitudes) {
  const usuarios = leer('usuarios');
  const nombreDe = (id) => {
    const u = usuarios.find((x) => x.id === id);
    return u ? `${u.nombre} ${u.apellido}` : 'Sistema';
  };

  return solicitudes.map((s) => {
    const adoptante = usuarios.find((u) => u.id === s.adoptanteId);
    return {
      ...s,
      adoptante: adoptante
        ? {
            id: adoptante.id,
            nombre: adoptante.nombre,
            apellido: adoptante.apellido,
            email: adoptante.email,
          }
        : null,
      historial: s.historial.map((p) => ({ ...p, usuarioNombre: nombreDe(p.usuarioId) })),
    };
  });
}

// El adoptante ve las suyas, el refugio las de sus mascotas y el
// administrador todas (RN12).
export function listar(usuario) {
  const todas = leer('solicitudes');

  if (usuario.rol === ROLES.ADMIN) return presentar(todas);

  if (usuario.rol === ROLES.REFUGIO) {
    const idsMascotas = leer('mascotas')
      .filter((m) => m.refugioId === usuario.refugioId)
      .map((m) => m.id);
    return presentar(todas.filter((s) => idsMascotas.includes(s.mascotaId)));
  }

  return presentar(todas.filter((s) => s.adoptanteId === usuario.id));
}

// RN07, RN10 y RN11: crear la solicitud. El adoptante sale de la sesión, no
// del cuerpo de la petición.
export function crear(usuario, datos) {
  if (datos.mascotaId === undefined || datos.mascotaId === null || datos.mascotaId === '') {
    throw datosInvalidos('Falta indicar la mascota');
  }
  const mascota = buscarPorId('mascotas', datos.mascotaId);
  if (!mascota) throw noEncontrado('No encontramos esa mascota');

  // RN07: solo las mascotas disponibles reciben solicitudes nuevas.
  if (mascota.estado !== ESTADOS_MASCOTA.DISPONIBLE) {
    throw datosInvalidos(
      `${mascota.nombre} no está recibiendo solicitudes (estado: ${mascota.estado})`,
    );
  }

  // RN11: una sola solicitud activa por adoptante y mascota.
  const yaTiene = leer('solicitudes').some(
    (s) =>
      s.adoptanteId === usuario.id &&
      s.mascotaId === mascota.id &&
      ESTADOS_ACTIVOS.includes(s.estado),
  );
  if (yaTiene) throw datosInvalidos(`Ya tenés una solicitud activa para ${mascota.nombre}`);

  // RN23: el mensaje es obligatorio, el refugio lo usa para evaluar.
  const errorMensaje = requerido(datos.mensaje, 'El mensaje');
  if (errorMensaje) throw datosInvalidos(errorMensaje);

  const nueva = {
    id: proximoId('solicitudes'),
    mascotaId: mascota.id,
    adoptanteId: usuario.id,
    fecha: hoy(),
    mensaje: String(datos.mensaje).trim(),
    estado: ESTADOS_SOLICITUD.PENDIENTE,
    historial: [paso(ESTADOS_SOLICITUD.PENDIENTE, usuario.id, 'Se envió la solicitud.')],
  };

  escribir('solicitudes', [...leer('solicitudes'), nueva]);
  return presentar([nueva])[0];
}

// La mascota acompaña a sus solicitudes: pasa a "En proceso" cuando una
// solicitud entra en evaluación, y vuelve a "Disponible" cuando se corta la
// última que estaba en evaluación. Al aprobar queda "Adoptada".
function ajustarMascota(mascota, estadoAnterior, nuevoEstado, solicitudesActuales, idSolicitud) {
  let destino = null;

  if (nuevoEstado === ESTADOS_SOLICITUD.APROBADA) {
    destino = ESTADOS_MASCOTA.ADOPTADA;
  } else if (
    nuevoEstado === ESTADOS_SOLICITUD.EN_EVALUACION &&
    mascota.estado === ESTADOS_MASCOTA.DISPONIBLE
  ) {
    destino = ESTADOS_MASCOTA.EN_PROCESO;
  } else if (
    estadoAnterior === ESTADOS_SOLICITUD.EN_EVALUACION &&
    [ESTADOS_SOLICITUD.RECHAZADA, ESTADOS_SOLICITUD.CANCELADA].includes(nuevoEstado) &&
    mascota.estado === ESTADOS_MASCOTA.EN_PROCESO
  ) {
    const sigueEvaluandose = solicitudesActuales.some(
      (s) =>
        s.id !== idSolicitud &&
        s.mascotaId === mascota.id &&
        s.estado === ESTADOS_SOLICITUD.EN_EVALUACION,
    );
    if (!sigueEvaluandose) destino = ESTADOS_MASCOTA.DISPONIBLE;
  }

  if (destino && transicionValidaMascota(mascota.estado, destino)) {
    escribir(
      'mascotas',
      leer('mascotas').map((m) => (m.id === mascota.id ? { ...m, estado: destino } : m)),
    );
  }
}

// RN12 a RN16 y RN22: cambiar el estado de una solicitud.
//   - El refugio de la mascota (o el administrador) la pasa a evaluación, la
//     rechaza, la aprueba o la cancela.
//   - El adoptante solo puede cancelar su propia solicitud.
//   - Al aprobar: la mascota queda "Adoptada" y las demás solicitudes activas
//     de esa mascota se cancelan solas, cada una con su paso en el historial.
export function cambiarEstado(usuario, id, nuevoEstado, motivo) {
  const solicitud = buscarPorId('solicitudes', id);
  if (!solicitud) throw noEncontrado('No encontramos esa solicitud');

  if (!Object.values(ESTADOS_SOLICITUD).includes(nuevoEstado)) {
    throw datosInvalidos('El estado no es válido');
  }

  const mascota = buscarPorId('mascotas', solicitud.mascotaId);
  const esLaPropia =
    usuario.rol === ROLES.ADOPTANTE && usuario.id === solicitud.adoptanteId;

  // Quién puede pedir el cambio.
  if (esLaPropia) {
    if (nuevoEstado !== ESTADOS_SOLICITUD.CANCELADA) {
      throw sinPermiso('Tu solicitud solo se puede cancelar');
    }
  } else if (!mascota || !puedeSobreRefugio(usuario, mascota.refugioId)) {
    throw sinPermiso('Solo el refugio de la mascota puede cambiar esta solicitud');
  }

  // RN13 y RN14: la transición tiene que ser válida.
  if (!transicionValidaSolicitud(solicitud.estado, nuevoEstado)) {
    throw datosInvalidos(
      nuevoEstado === ESTADOS_SOLICITUD.APROBADA
        ? 'Solo se puede aprobar una solicitud que está en evaluación'
        : `Una solicitud «${solicitud.estado}» no puede pasar a «${nuevoEstado}»`,
    );
  }

  // El motivo del rechazo es obligatorio.
  const razon = String(motivo ?? '').trim();
  if (nuevoEstado === ESTADOS_SOLICITUD.RECHAZADA && !razon) {
    throw datosInvalidos('Escribí el motivo del rechazo');
  }

  // Se controla antes de tocar nada, para no dejar la solicitud aprobada con
  // una mascota que no puede pasar a "Adoptada".
  if (
    nuevoEstado === ESTADOS_SOLICITUD.APROBADA &&
    !transicionValidaMascota(mascota.estado, ESTADOS_MASCOTA.ADOPTADA)
  ) {
    throw datosInvalidos(
      `${mascota.nombre} está «${mascota.estado}» y no se puede marcar como adoptada`,
    );
  }

  const motivoFinal = razon || motivoPorDefecto(nuevoEstado, usuario);
  const conPaso = (s, estado, texto) => ({
    ...s,
    estado,
    historial: [...s.historial, paso(estado, usuario.id, texto)],
  });

  let actualizada;
  const nuevas = leer('solicitudes').map((s) => {
    if (s.id === solicitud.id) {
      actualizada = conPaso(s, nuevoEstado, motivoFinal);
      return actualizada;
    }
    // RN16: al aprobar, las demás solicitudes activas de esa mascota se cancelan.
    if (
      nuevoEstado === ESTADOS_SOLICITUD.APROBADA &&
      s.mascotaId === solicitud.mascotaId &&
      ESTADOS_ACTIVOS.includes(s.estado)
    ) {
      return conPaso(s, ESTADOS_SOLICITUD.CANCELADA, 'La mascota fue adoptada.');
    }
    return s;
  });

  escribir('solicitudes', nuevas);
  ajustarMascota(mascota, solicitud.estado, nuevoEstado, nuevas, solicitud.id);

  return presentar([actualizada])[0];
}