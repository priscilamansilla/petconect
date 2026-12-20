import { createContext, useContext, useEffect, useState } from 'react';
import { api, ErrorApi } from '../api/cliente';
import { ESTADOS_SOLICITUD } from '../data/options';
import { useAuth } from './AuthContext';
import { usePets } from './PetContext';

const ApplicationContext = createContext(null);

const ESTADOS_ACTIVOS = [
  ESTADOS_SOLICITUD.PENDIENTE,
  ESTADOS_SOLICITUD.EN_EVALUACION,
];

function mensajeDe(error) {
  return error instanceof ErrorApi
    ? error.message
    : 'Ocurrió un error inesperado. Probá de nuevo.';
}

export function ApplicationProvider({ children }) {
  const { usuarioActual } = useAuth();
  const { recargar: recargarMascotas } = usePets();
  const [solicitudes, setSolicitudes] = useState([]);
  const [cargando, setCargando] = useState(false);

  // El servidor devuelve solo las que le corresponden a quien tiene la sesión:
  // el adoptante las suyas, el refugio las de sus mascotas y el admin todas.
  async function recargar() {
    if (!usuarioActual) {
      setSolicitudes([]);
      return;
    }
    setCargando(true);
    try {
      setSolicitudes(await api.get('/solicitudes'));
    } catch {
      setSolicitudes([]);
    } finally {
      setCargando(false);
    }
  }

  useEffect(() => {
    recargar();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [usuarioActual?.id]);

  function solicitudesDeAdoptante(adoptanteId) {
    return solicitudes.filter((s) => s.adoptanteId === Number(adoptanteId));
  }

  function solicitudesDeMascota(mascotaId) {
    return solicitudes.filter((s) => s.mascotaId === Number(mascotaId));
  }

  // RN11: no puede haber más de una solicitud activa del mismo adoptante
  // para la misma mascota.
  function tieneSolicitudActiva(adoptanteId, mascotaId) {
    return solicitudes.some(
      (s) =>
        s.adoptanteId === Number(adoptanteId) &&
        s.mascotaId === Number(mascotaId) &&
        ESTADOS_ACTIVOS.includes(s.estado),
    );
  }

  // Las funciones de abajo devuelven una promesa con { ok: true } o
  // { ok: false, error: 'mensaje para mostrar' }. Hay que llamarlas con await.

  // RN07, RN10 y RN11: las controla el servidor. El adoptante sale del token,
  // por eso ya no se manda adoptanteId.
  async function crearSolicitud(datos) {
    try {
      const nueva = await api.post('/solicitudes', {
        mascotaId: datos.mascotaId,
        mensaje: datos.mensaje,
      });
      setSolicitudes((actuales) => [...actuales, nueva]);
      return { ok: true, solicitud: nueva };
    } catch (error) {
      return { ok: false, error: mensajeDe(error) };
    }
  }

  // RN13 a RN16 y RN22: el servidor valida quién puede, la transición, el
  // motivo del rechazo, cancela las demás solicitudes al aprobar y cambia el
  // estado de la mascota. Después se recarga todo para mostrar el resultado.
  // El parámetro usuarioId se mantiene por compatibilidad: el servidor usa el
  // usuario del token.
  async function cambiarEstadoSolicitud(id, nuevoEstado, usuarioId, motivo) {
    try {
      await api.patch(`/solicitudes/${Number(id)}/estado`, {
        estado: nuevoEstado,
        motivo,
      });
      await Promise.all([recargar(), recargarMascotas()]);
      return { ok: true };
    } catch (error) {
      return { ok: false, error: mensajeDe(error) };
    }
  }

  // RN14, RN15 y RN16: solo se aprueba desde "En evaluación".
  function aprobarSolicitud(id, usuarioId, motivo = '') {
    return cambiarEstadoSolicitud(
      id,
      ESTADOS_SOLICITUD.APROBADA,
      usuarioId,
      motivo,
    );
  }

  const valor = {
    solicitudes,
    setSolicitudes,
    cargando,
    recargar,
    solicitudesDeAdoptante,
    solicitudesDeMascota,
    tieneSolicitudActiva,
    crearSolicitud,
    cambiarEstadoSolicitud,
    aprobarSolicitud,
  };

  return (
    <ApplicationContext.Provider value={valor}>
      {children}
    </ApplicationContext.Provider>
  );
}

export function useApplications() {
  const contexto = useContext(ApplicationContext);
  if (!contexto)
    throw new Error(
      'useApplications tiene que usarse dentro de <ApplicationProvider>',
    );
  return contexto;
}