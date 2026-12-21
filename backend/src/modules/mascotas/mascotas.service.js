// Responsable: Antonella Capello
// Lógica de mascotas. Acá se decide quién puede hacer cada cosa y qué cambios
// de estado valen. Las funciones lanzan errores (400, 403, 404) y el
// middleware de errores los convierte en { "error": "mensaje" }.

import {
  CIUDADES,
  ESPECIES,
  ESTADOS_MASCOTA,
  ESTADOS_SOLICITUD,
  RANGOS_EDAD,
  ROLES,
  SEXOS,
  TAMANOS,
} from '../../config/opciones.js';
import { puedeSobreRefugio } from '../../middlewares/roles.middleware.js';
import { datosInvalidos, noEncontrado, sinPermiso } from '../../utils/errores.js';
import { hoy, transicionValidaMascota, validarMascota } from '../../utils/reglas.js';
import { buscarPorId, escribir, leer, proximoId } from '../../utils/storage.js';
import { primerError, requerido, unoDe } from '../../utils/validaciones.js';

// Las mascotas nuevas todavía no tienen foto propia: se les pone una
// ilustración según la especie.
const FOTO_POR_ESPECIE = {
  Perro: 'pets/max.svg',
  Gato: 'pets/nala.svg',
  Conejo: 'pets/pelusa.svg',
};

const ESTADOS_ACTIVOS = [ESTADOS_SOLICITUD.PENDIENTE, ESTADOS_SOLICITUD.EN_EVALUACION];

const ERROR_RN06 = 'Solo el refugio responsable puede modificar esta publicación';

// Campos que el cliente puede definir. El id, el refugio, la foto y la fecha
// de publicación nunca se toman del cuerpo de la petición.
function limpiar(datos) {
  return {
    nombre: String(datos.nombre).trim(),
    ...(datos.raza !== undefined ? { raza: String(datos.raza).trim() } : {}),
    especie: datos.especie,
    edad: Number(datos.edad),
    sexo: datos.sexo,
    tamano: datos.tamano,
    descripcion: String(datos.descripcion).trim(),
    ciudad: datos.ciudad,
    vacunado: Boolean(datos.vacunado),
    castrado: Boolean(datos.castrado),
    aptoNinos: Boolean(datos.aptoNinos),
    aptoDepartamento: Boolean(datos.aptoDepartamento),
  };
}

// RN05 y RN23: campos obligatorios y valores permitidos. Si algo falla, lanza
// un 400 con el primer mensaje.
function validarDatos(datos, { exigirRaza = false } = {}) {
  const errores = validarMascota(datos);

  const comprobar = (campo, lista, nombre) => {
    if (errores[campo]) return;
    const mensaje = unoDe(datos[campo], lista, nombre);
    if (mensaje) errores[campo] = mensaje;
  };
  comprobar('especie', ESPECIES, 'La especie');
  comprobar('sexo', SEXOS, 'El sexo');
  comprobar('tamano', TAMANOS, 'El tamaño');
  comprobar('ciudad', CIUDADES, 'La ubicación');

  if (!errores.edad && !Number.isInteger(Number(datos.edad))) {
    errores.edad = 'La edad tiene que ser un número entero';
  }
  if (exigirRaza) {
    const mensaje = requerido(datos.raza, 'La raza');
    if (mensaje) errores.raza = mensaje;
  }

  const mensaje = primerError(errores);
  if (mensaje) throw datosInvalidos(mensaje);
}

// El refugio tiene que existir y estar activo.
function refugioActivo(id) {
  const refugio = buscarPorId('refugios', id);
  if (!refugio || !refugio.activo) {
    throw datosInvalidos('Seleccioná un refugio activo existente');
  }
  return refugio.id;
}

// RN06: un refugio solo toca sus mascotas; el administrador puede todo.
function exigirPermiso(usuario, mascota) {
  if (!puedeSobreRefugio(usuario, mascota.refugioId)) throw sinPermiso(ERROR_RN06);
}

// RN08: el cambio de estado tiene que ser una transición válida. Igual que en
// el panel de administración, no se desactiva una mascota con solicitudes
// activas, ni se la vuelve a "Disponible" si alguna está en evaluación.
function exigirCambioDeEstadoValido(mascota, nuevoEstado) {
  if (!Object.values(ESTADOS_MASCOTA).includes(nuevoEstado)) {
    throw datosInvalidos('El estado no es válido');
  }
  if (nuevoEstado === mascota.estado) return;

  if (!transicionValidaMascota(mascota.estado, nuevoEstado)) {
    throw datosInvalidos(
      `Una mascota «${mascota.estado}» no puede pasar a «${nuevoEstado}»`,
    );
  }

  const activas = leer('solicitudes').filter(
    (s) => s.mascotaId === mascota.id && ESTADOS_ACTIVOS.includes(s.estado),
  );
  if (nuevoEstado === ESTADOS_MASCOTA.INACTIVA && activas.length > 0) {
    throw datosInvalidos('Resolvé las solicitudes activas antes de desactivar esta mascota');
  }
  if (
    nuevoEstado === ESTADOS_MASCOTA.DISPONIBLE &&
    activas.some((s) => s.estado === ESTADOS_SOLICITUD.EN_EVALUACION)
  ) {
    throw datosInvalidos('No se puede volver a Disponible mientras haya solicitudes en evaluación');
  }
}

function guardar(mascotaActualizada) {
  escribir(
    'mascotas',
    leer('mascotas').map((m) => (m.id === mascotaActualizada.id ? mascotaActualizada : m)),
  );
  return mascotaActualizada;
}

// RN17: todos los filtros que lleguen se aplican juntos.
export function listar(filtros = {}) {
  const rango = RANGOS_EDAD.find((r) => r.id === filtros.rangoEdad);
  const texto = String(filtros.texto ?? '').trim().toLowerCase();
  const hayEdad = filtros.edad !== undefined && String(filtros.edad).trim() !== '';

  return leer('mascotas').filter((m) => {
    if (filtros.especie && m.especie !== filtros.especie) return false;
    if (filtros.tamano && m.tamano !== filtros.tamano) return false;
    if (filtros.sexo && m.sexo !== filtros.sexo) return false;
    if (filtros.ciudad && m.ciudad !== filtros.ciudad) return false;
    if (filtros.estado && m.estado !== filtros.estado) return false;
    if (filtros.refugioId && m.refugioId !== Number(filtros.refugioId)) return false;
    if (hayEdad && m.edad !== Number(filtros.edad)) return false;
    if (rango && (m.edad < rango.min || m.edad >= rango.max)) return false;
    if (
      texto &&
      !m.nombre.toLowerCase().includes(texto) &&
      !m.descripcion.toLowerCase().includes(texto)
    ) {
      return false;
    }
    return true;
  });
}

export function obtener(id) {
  const mascota = buscarPorId('mascotas', id);
  if (!mascota) throw noEncontrado('No encontramos esa mascota');
  return mascota;
}

// RN05: la mascota nueva siempre arranca "Disponible". Un refugio publica para
// sí mismo (el refugioId sale de su sesión, no del cuerpo); el administrador
// elige el refugio.
export function crear(usuario, datos) {
  const esAdmin = usuario.rol === ROLES.ADMIN;
  validarDatos(datos, { exigirRaza: esAdmin });

  let refugioId;
  if (esAdmin) {
    refugioId = refugioActivo(datos.refugioId);
  } else {
    if (usuario.refugioId == null) throw sinPermiso('Tu cuenta no está asociada a un refugio');
    refugioId = usuario.refugioId;
  }

  const nueva = {
    id: proximoId('mascotas'),
    ...limpiar(datos),
    estado: ESTADOS_MASCOTA.DISPONIBLE,
    refugioId,
    foto: FOTO_POR_ESPECIE[datos.especie] ?? 'favicon.svg',
    fechaPublicacion: hoy(),
  };

  escribir('mascotas', [...leer('mascotas'), nueva]);
  return nueva;
}

// RN06 y RN08: edita los datos de una publicación. La fecha y la foto no
// cambian; el refugio solo lo puede cambiar el administrador.
export function editar(usuario, id, datos) {
  const mascota = obtener(id);
  exigirPermiso(usuario, mascota);

  const esAdmin = usuario.rol === ROLES.ADMIN;
  validarDatos(datos, { exigirRaza: esAdmin });

  let refugioId = mascota.refugioId;
  if (esAdmin && datos.refugioId !== undefined && Number(datos.refugioId) !== refugioId) {
    refugioId = refugioActivo(datos.refugioId);
  }

  let estado = mascota.estado;
  if (datos.estado !== undefined && datos.estado !== mascota.estado) {
    exigirCambioDeEstadoValido(mascota, datos.estado);
    estado = datos.estado;
  }

  return guardar({
    ...mascota,
    ...limpiar(datos),
    refugioId,
    estado,
    // La foto se conserva siempre. Antes se reemplazaba por la ilustración
    // genérica de la especie cuando editaba el administrador, y eso le borraba
    // la foto propia a cualquier mascota del catálogo (a Pupy le quedaba la de
    // Max). La foto solo se asigna al publicar, en crear().
    foto: mascota.foto,
  });
}

// RN08: cambio de estado validando la transición.
export function cambiarEstado(usuario, id, nuevoEstado) {
  const mascota = obtener(id);
  exigirPermiso(usuario, mascota);
  exigirCambioDeEstadoValido(mascota, nuevoEstado);
  return guardar({ ...mascota, estado: nuevoEstado });
}

// RN09: una mascota con solicitudes no se borra, se desactiva (así se
// conserva el historial). Una sin solicitudes se elimina de verdad.
export function eliminar(usuario, id) {
  const mascota = obtener(id);
  exigirPermiso(usuario, mascota);

  const tieneSolicitudes = leer('solicitudes').some((s) => s.mascotaId === mascota.id);
  if (tieneSolicitudes) {
    exigirCambioDeEstadoValido(mascota, ESTADOS_MASCOTA.INACTIVA);
    return { desactivada: true, mascota: guardar({ ...mascota, estado: ESTADOS_MASCOTA.INACTIVA }) };
  }

  escribir('mascotas', leer('mascotas').filter((m) => m.id !== mascota.id));
  // Que no queden favoritos apuntando a una mascota que ya no existe.
  escribir('favoritos', leer('favoritos').filter((f) => f.mascotaId !== mascota.id));
  return { desactivada: false };
}