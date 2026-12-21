import { createContext, useContext, useEffect, useState } from 'react';
import { api, ErrorApi } from '../api/cliente';
import {
  CIUDADES,
  ESPECIES,
  ESTADOS_MASCOTA,
  RANGOS_EDAD,
  ROLES,
  SEXOS,
  TAMANOS,
} from '../data/options';
import { validarMascota } from '../utils/reglas';
import { useAuth } from './AuthContext';

const PetContext = createContext(null);

const ESTADOS_MASCOTA_VALIDOS = Object.values(ESTADOS_MASCOTA);

// Deja los datos del formulario listos para mandar: sin espacios sobrantes
// y con la edad como número.
function normalizar(datos) {
  return {
    nombre: datos.nombre.trim(),
    ...(datos.raza !== undefined ? { raza: String(datos.raza).trim() } : {}),
    especie: datos.especie,
    edad: Number(datos.edad),
    sexo: datos.sexo,
    tamano: datos.tamano,
    descripcion: datos.descripcion.trim(),
    ciudad: datos.ciudad,
    vacunado: Boolean(datos.vacunado),
    castrado: Boolean(datos.castrado),
    aptoNinos: Boolean(datos.aptoNinos),
    aptoDepartamento: Boolean(datos.aptoDepartamento),
  };
}

// Convierte cualquier error en el texto que se muestra en pantalla. Los
// errores de la API traen el mensaje que escribió el servidor.
function mensajeDe(error) {
  return error instanceof ErrorApi
    ? error.message
    : 'Ocurrió un error inesperado. Probá de nuevo.';
}

// RN05, RN08 y RN23: validación de los campos del formulario de admin.
// El servidor vuelve a validar todo; esto es para marcar el campo en pantalla.
function validarDatosAdminMascota(datos) {
  const errores = validarMascota(datos);
  if (!ESPECIES.includes(datos.especie)) errores.especie = 'Seleccioná una especie válida.';
  if (!SEXOS.includes(datos.sexo)) errores.sexo = 'Seleccioná un sexo válido.';
  if (!TAMANOS.includes(datos.tamano)) errores.tamano = 'Seleccioná un tamaño válido.';
  if (!CIUDADES.includes(datos.ciudad)) errores.ciudad = 'Seleccioná una ubicación válida.';
  if (!String(datos.raza ?? '').trim()) errores.raza = 'La raza es obligatoria.';
  if (!Number.isInteger(Number(datos.edad))) errores.edad = 'La edad debe ser un número entero.';
  if (!ESTADOS_MASCOTA_VALIDOS.includes(datos.estado)) errores.estado = 'Seleccioná un estado válido.';
  return errores;
}

// RN21 y RN23: valida los datos obligatorios y el formato de correo del refugio.
function validarDatosRefugio(datos) {
  const nombre = String(datos.nombre ?? '').trim();
  const responsable = String(datos.responsable ?? '').trim();
  const email = String(datos.email ?? '').trim().toLowerCase();
  const telefono = String(datos.telefono ?? '').trim();
  const ciudad = String(datos.ciudad ?? '').trim();
  const descripcion = String(datos.descripcion ?? '').trim();

  // El responsable es opcional: los refugios no lo guardan y la pantalla de
  // administración lo deduce de la cuenta asociada al refugio.
  if (!nombre || !email || !telefono || !ciudad || !descripcion) {
    return { error: 'Completá nombre, correo, teléfono, ubicación y descripción.' };
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) {
    return { error: 'Escribí un correo electrónico válido.' };
  }
  if (!CIUDADES.includes(ciudad)) {
    return { error: 'Seleccioná una ubicación válida.' };
  }
  return { nombre, responsable, email, telefono, ciudad, descripcion };
}

export function PetProvider({ children }) {
  const { usuarioActual } = useAuth();

  // Las mascotas y los refugios se obtienen de la API.
  const [mascotas, setMascotas] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [errorCarga, setErrorCarga] = useState('');
  const [refugios, setRefugios] = useState([]);
  const [errorRefugios, setErrorRefugios] = useState('');

  useEffect(() => {
    let vigente = true;
    api.get('/refugios').then(
      (lista) => {
        if (vigente) {
          setRefugios(lista);
          setErrorRefugios('');
        }
      },
      (error) => {
        if (vigente) setErrorRefugios(mensajeDe(error));
      },
    );
    return () => { vigente = false; };
  }, []);

  // Pide la lista completa al servidor. Se usa al abrir la página, cuando
  // cambia la sesión y cuando una solicitud modifica el estado de una mascota.
  async function recargar() {
    try {
      const lista = await api.get('/mascotas');
      setMascotas(lista);
      setErrorCarga('');
    } catch (error) {
      setErrorCarga(mensajeDe(error));
    } finally {
      setCargando(false);
    }
  }

  useEffect(() => {
    recargar();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [usuarioActual?.id]);

  // Actualiza (o agrega) una mascota en la lista con lo que devolvió el servidor.
  function guardarLocal(mascota) {
    setMascotas((actuales) =>
      actuales.some((m) => m.id === mascota.id)
        ? actuales.map((m) => (m.id === mascota.id ? mascota : m))
        : [...actuales, mascota],
    );
  }

  // Ejecuta una acción contra la API y devuelve { ok: false, error } si falla.
  async function ejecutar(accion) {
    try {
      return await accion();
    } catch (error) {
      return { ok: false, error: mensajeDe(error) };
    }
  }

  function obtenerMascota(id) {
    return mascotas.find((m) => m.id === Number(id)) ?? null;
  }

  function obtenerRefugio(id) {
    return refugios.find((r) => r.id === Number(id)) ?? null;
  }

  function mascotasDeRefugio(refugioId) {
    return mascotas.filter((m) => m.refugioId === Number(refugioId));
  }

  // RN17: los filtros seleccionados se aplican todos juntos.
  function filtrar(filtros) {
    return mascotas.filter((mascota) => {
      if (filtros.especie && mascota.especie !== filtros.especie) return false;
      if (filtros.tamano && mascota.tamano !== filtros.tamano) return false;
      if (filtros.sexo && mascota.sexo !== filtros.sexo) return false;
      if (filtros.ciudad && mascota.ciudad !== filtros.ciudad) return false;
      if (filtros.estado && mascota.estado !== filtros.estado) return false;

      if (filtros.rangoEdad) {
        const rango = RANGOS_EDAD.find((r) => r.id === filtros.rangoEdad);
        if (rango && (mascota.edad < rango.min || mascota.edad >= rango.max))
          return false;
      }

      if (filtros.texto) {
        const texto = filtros.texto.toLowerCase();
        const coincide =
          mascota.nombre.toLowerCase().includes(texto) ||
          mascota.descripcion.toLowerCase().includes(texto);
        if (!coincide) return false;
      }

      return true;
    });
  }

  // RN02, RN03 y RN21: la gestión de refugios es solo del administrador.
  function puedeAdministrarCatalogos() {
    return usuarioActual?.rol === ROLES.ADMIN;
  }

  // Las funciones que modifican datos devuelven una promesa con
  // { ok: true } o { ok: false, error: 'mensaje para mostrar' }.
  // Hay que llamarlas con await.

  // RN05: alta de una publicación. El servidor la asocia al refugio de la
  // sesión y siempre la deja "Disponible".
  async function publicarMascota(datos) {
    if (usuarioActual?.rol !== ROLES.REFUGIO || usuarioActual.refugioId == null) {
      return { ok: false, error: 'Solo un refugio puede publicar mascotas.' };
    }

    const errores = validarMascota(datos);
    if (Object.keys(errores).length > 0) {
      return { ok: false, error: 'Revisá los datos del formulario.', errores };
    }

    return ejecutar(async () => {
      const mascota = await api.post('/mascotas', normalizar(datos));
      guardarLocal(mascota);
      return { ok: true, mascota };
    });
  }

  // RN05, RN06, RN21 y RN23: alta desde el panel de administración.
  async function publicarMascotaAdmin(datos) {
    if (!puedeAdministrarCatalogos()) {
      return { ok: false, error: 'Solo la administración puede registrar mascotas desde este panel.' };
    }
    const errores = validarDatosAdminMascota(datos);
    if (Object.keys(errores).length > 0) {
      return { ok: false, error: 'Revisá los datos de la mascota.', errores };
    }

    return ejecutar(async () => {
      let mascota = await api.post('/mascotas', {
        ...normalizar(datos),
        refugioId: Number(datos.refugioId),
      });

      // El servidor siempre crea la mascota "Disponible". Si el administrador
      // eligió otro estado, se pide el cambio aparte (el servidor valida la
      // transición).
      if (datos.estado && datos.estado !== mascota.estado) {
        try {
          mascota = await api.patch(`/mascotas/${mascota.id}/estado`, {
            estado: datos.estado,
          });
        } catch (error) {
          guardarLocal(mascota);
          return {
            ok: false,
            error: `La mascota se creó como «Disponible», pero no se pudo cambiar el estado: ${mensajeDe(error)}`,
          };
        }
      }

      guardarLocal(mascota);
      return { ok: true, mascota };
    });
  }

  // RN06 y RN08: edita los datos de una publicación. Si el estado cambia, el
  // servidor controla que sea una transición válida y que el refugio sea el
  // responsable.
  async function editarMascota(id, datos) {
    const errores = validarMascota(datos);
    if (Object.keys(errores).length > 0) {
      return { ok: false, error: 'Revisá los datos del formulario.', errores };
    }

    return ejecutar(async () => {
      const cuerpo = {
        ...normalizar(datos),
        ...(datos.estado !== undefined ? { estado: datos.estado } : {}),
      };
      const mascota = await api.put(`/mascotas/${Number(id)}`, cuerpo);
      guardarLocal(mascota);
      return { ok: true, mascota };
    });
  }

  // RN06, RN08, RN21, RN23 y RN24: edición desde el panel de administración.
  async function editarMascotaAdmin(id, datos) {
    if (!puedeAdministrarCatalogos()) {
      return { ok: false, error: 'Solo la administración puede editar mascotas desde este panel.' };
    }
    const errores = validarDatosAdminMascota(datos);
    if (Object.keys(errores).length > 0) {
      return { ok: false, error: 'Revisá los datos de la mascota.', errores };
    }

    return ejecutar(async () => {
      const mascota = await api.put(`/mascotas/${Number(id)}`, {
        ...normalizar(datos),
        refugioId: Number(datos.refugioId),
        estado: datos.estado,
      });
      guardarLocal(mascota);
      return { ok: true, mascota };
    });
  }

  // RN08: cambio de estado. El servidor valida la transición y quién lo pide.
  async function cambiarEstado(id, nuevoEstado) {
    return ejecutar(async () => {
      const mascota = await api.patch(`/mascotas/${Number(id)}/estado`, {
        estado: nuevoEstado,
      });
      guardarLocal(mascota);
      return { ok: true };
    });
  }

  // RN09: el servidor decide. Si la mascota tiene solicitudes la desactiva;
  // si no, la elimina. Ya no hace falta avisar si tiene solicitudes.
  async function eliminarMascota(id) {
    return ejecutar(async () => {
      const resultado = await api.borrar(`/mascotas/${Number(id)}`);
      if (resultado.desactivada) {
        guardarLocal(resultado.mascota);
      } else {
        setMascotas((actuales) => actuales.filter((m) => m.id !== Number(id)));
      }
      return { ok: true, desactivada: Boolean(resultado.desactivada) };
    });
  }

  // ---- Refugios ----

  // RN21 y RN23: crea refugios con correo único y datos validados.
  async function crearRefugioAdmin(datos) {
    if (!puedeAdministrarCatalogos()) {
      return { ok: false, error: 'Solo la administración puede gestionar refugios.' };
    }
    const valido = validarDatosRefugio(datos);
    if (valido.error) return { ok: false, error: valido.error };
    if (refugios.some((r) => r.email.trim().toLowerCase() === valido.email)) {
      return { ok: false, error: 'Ya existe un refugio con ese correo.' };
    }
    return ejecutar(async () => {
      const nuevo = await api.post('/refugios', { ...valido, activo: datos.activo !== false });
      setRefugios((actuales) => [...actuales, nuevo]);
      return { ok: true, refugio: nuevo };
    });
  }

  // RN21 y RN23: modifica la información conservando el estado actual y evitando correos duplicados.
  async function actualizarRefugioAdmin(id, datos) {
    if (!puedeAdministrarCatalogos()) {
      return { ok: false, error: 'Solo la administración puede gestionar refugios.' };
    }
    const existente = refugios.find((r) => r.id === Number(id));
    if (!existente) return { ok: false, error: 'No encontramos ese refugio.' };
    const valido = validarDatosRefugio(datos);
    if (valido.error) return { ok: false, error: valido.error };
    if (refugios.some((r) => r.id !== existente.id && r.email.trim().toLowerCase() === valido.email)) {
      return { ok: false, error: 'Ya existe un refugio con ese correo.' };
    }
    return ejecutar(async () => {
      const actualizado = await api.put(`/refugios/${existente.id}`, {
        ...valido,
        activo: datos.activo === undefined ? existente.activo : Boolean(datos.activo),
      });
      setRefugios((actuales) =>
        actuales.map((r) => (r.id === existente.id ? actualizado : r)),
      );
      return { ok: true, refugio: actualizado };
    });
  }

  // RN21 y RN24: actualiza el estado administrativo del refugio conservando sus registros asociados.
  async function cambiarEstadoRefugioAdmin(id, activo) {
    if (!puedeAdministrarCatalogos()) {
      return { ok: false, error: 'Solo la administración puede gestionar refugios.' };
    }
    const refugioId = Number(id);
    if (!refugios.some((r) => r.id === refugioId)) {
      return { ok: false, error: 'No encontramos ese refugio.' };
    }
    const refugio = refugios.find((r) => r.id === refugioId);
    return ejecutar(async () => {
      const actualizado = await api.put(`/refugios/${refugioId}`, {
        ...refugio,
        activo: Boolean(activo),
      });
      setRefugios((actuales) =>
        actuales.map((r) => (r.id === refugioId ? actualizado : r)),
      );
      return { ok: true, refugio: actualizado };
    });
  }

  const valor = {
    mascotas,
    setMascotas,
    cargando,
    errorCarga,
    recargar,
    refugios,
    errorRefugios,
    disponibles: mascotas.filter(
      (m) => m.estado === ESTADOS_MASCOTA.DISPONIBLE,
    ),
    obtenerMascota,
    obtenerRefugio,
    mascotasDeRefugio,
    filtrar,
    publicarMascota,
    publicarMascotaAdmin,
    editarMascota,
    editarMascotaAdmin,
    cambiarEstado,
    eliminarMascota,
    crearRefugioAdmin,
    actualizarRefugioAdmin,
    cambiarEstadoRefugioAdmin,
  };

  return <PetContext.Provider value={valor}>{children}</PetContext.Provider>;
}

export function usePets() {
  const contexto = useContext(PetContext);
  if (!contexto)
    throw new Error('usePets tiene que usarse dentro de <PetProvider>');
  return contexto;
}
