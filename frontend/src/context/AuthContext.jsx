// Responsable: Priscila Mansilla
//
// La sesión del usuario. Antes esto leía el array de usuarios de
// src/data/users.js y comparaba la contraseña en el navegador. Ahora no:
// quien valida es la API, y acá solo guardamos el token y el usuario que nos
// devuelve.
//
// Lo importante para las demás pantallas: las funciones que antes devolvían
// el resultado al toque ahora son asíncronas. Donde antes iba
//
//   const resultado = iniciarSesion(email, password);
//
// ahora va
//
//   const resultado = await iniciarSesion(email, password);
//
// Siguen devolviendo lo mismo: { ok: true, usuario } o { ok: false, error }.

import { createContext, useCallback, useContext, useEffect, useState } from "react";

import { api, borrarToken, guardarToken, obtenerToken } from "../api/cliente";
import { ROLES } from "../data/options";

const AuthContext = createContext(null);

// Convierte cualquier error de la API en el { ok: false, error } que ya
// esperan los formularios.
async function intentar(accion) {
  try {
    return { ok: true, ...(await accion()) };
  } catch (error) {
    return { ok: false, error: error.message };
  }
}

export function AuthProvider({ children }) {
  const [usuarioActual, setUsuarioActual] = useState(null);

  // Mientras comprobamos el token guardado no sabemos todavía si hay sesión.
  // Sin esto, al recargar una página privada se vería un parpadeo de
  // "necesitás iniciar sesión" antes de que llegue la respuesta.
  const [cargandoSesion, setCargandoSesion] = useState(true);

  // La lista completa de usuarios es solo para el panel de administración
  // (endpoint GET /api/usuarios, que hace Juana). Para los demás roles queda
  // vacía, porque la API no se la entrega.
  const [usuarios, setUsuarios] = useState([]);

  // Al abrir la aplicación: si hay un token guardado, le preguntamos a la API
  // de quién es. Si está vencido o la cuenta fue dada de baja, lo tiramos.
  useEffect(() => {
    let cancelado = false;

    async function recuperarSesion() {
      if (!obtenerToken()) {
        if (!cancelado) setCargandoSesion(false);
        return;
      }
      try {
        const { usuario } = await api.get("/auth/yo");
        if (!cancelado) setUsuarioActual(usuario);
      } catch {
        borrarToken();
        if (!cancelado) setUsuarioActual(null);
      } finally {
        if (!cancelado) setCargandoSesion(false);
      }
    }

    recuperarSesion();
    return () => {
      cancelado = true;
    };
  }, []);

  const esAdmin = usuarioActual?.rol === ROLES.ADMIN;

  // Trae la lista de usuarios. Solo funciona con una cuenta de administración.
  const refrescarUsuarios = useCallback(async () => {
    if (!esAdmin) {
      setUsuarios([]);
      return [];
    }
    try {
      const lista = await api.get("/usuarios");
      setUsuarios(lista);
      return lista;
    } catch {
      // Todavía puede no existir el endpoint mientras lo estamos escribiendo.
      setUsuarios([]);
      return [];
    }
  }, [esAdmin]);

  useEffect(() => {
    refrescarUsuarios();
  }, [refrescarUsuarios]);

  // RN01: alta de usuario. Quien se registra solo entra siempre como
  // adoptante; eso lo decide la API, no esta pantalla.
  async function registrar(datos) {
    return intentar(async () => {
      const { token, usuario } = await api.post("/auth/registro", datos);
      guardarToken(token);
      setUsuarioActual(usuario);
      return { usuario };
    });
  }

  // RN04: la API rechaza las cuentas desactivadas y devuelve el motivo.
  async function iniciarSesion(email, password) {
    return intentar(async () => {
      const { token, usuario } = await api.post("/auth/login", {
        email,
        password,
      });
      guardarToken(token);
      setUsuarioActual(usuario);
      return { usuario };
    });
  }

  function cerrarSesion() {
    borrarToken();
    setUsuarioActual(null);
    setUsuarios([]);
  }

  // RN06: el usuario edita sus propios datos. Lo usa la pantalla de perfil
  // para cambiar las preferencias de compatibilidad.
  async function actualizarPerfil(cambios) {
    return intentar(async () => {
      const { usuario } = await api.put("/auth/perfil", cambios);
      setUsuarioActual(usuario);
      return { usuario };
    });
  }

  // ---------------------------------------------------------------------
  // Gestión de usuarios (panel de administración)
  //
  // JUANA: estas cuatro funciones ya llaman a los endpoints del contrato, así
  // que en cuanto tengas /api/usuarios andando las pantallas de admin
  // funcionan sin tocar este archivo. Si al final cambiás alguna ruta,
  // avisame y la corrijo acá.
  // ---------------------------------------------------------------------

  async function crearUsuario(datos) {
    const resultado = await intentar(async () => ({
      usuario: await api.post("/usuarios", datos),
    }));
    if (resultado.ok) await refrescarUsuarios();
    return resultado;
  }

  async function actualizarUsuario(id, datos) {
    const resultado = await intentar(async () => ({
      usuario: await api.put(`/usuarios/${id}`, datos),
    }));
    if (resultado.ok) await refrescarUsuarios();
    return resultado;
  }

  // El panel ya tenía esta opción, así que sumamos DELETE /usuarios/:id al
  // contrato. Lo normal es desactivar (RN04) y no borrar, para no perder el
  // historial de solicitudes.
  async function eliminarUsuario(id) {
    const resultado = await intentar(async () => {
      await api.borrar(`/usuarios/${id}`);
      return {};
    });
    if (resultado.ok) await refrescarUsuarios();
    return resultado;
  }

  // RN04: desactiva la cuenta en vez de borrarla.
  async function cambiarEstadoUsuario(id, activo) {
    const resultado = await intentar(async () => ({
      usuario: await api.patch(`/usuarios/${id}/estado`, { activo }),
    }));
    if (resultado.ok) await refrescarUsuarios();
    return resultado;
  }

  async function cambiarRolUsuario(id, rol, refugioId = null) {
    const resultado = await intentar(async () => ({
      usuario: await api.patch(`/usuarios/${id}/rol`, { rol, refugioId }),
    }));
    if (resultado.ok) await refrescarUsuarios();
    return resultado;
  }

  const valor = {
    usuarios,
    refrescarUsuarios,
    usuarioActual,
    cargandoSesion,
    estaAutenticado: Boolean(usuarioActual),
    esAdoptante: usuarioActual?.rol === ROLES.ADOPTANTE,
    esRefugio: usuarioActual?.rol === ROLES.REFUGIO,
    esAdmin,
    registrar,
    iniciarSesion,
    cerrarSesion,
    actualizarPerfil,
    crearUsuario,
    actualizarUsuario,
    eliminarUsuario,
    cambiarEstadoUsuario,
    cambiarRolUsuario,
  };

  return <AuthContext.Provider value={valor}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const contexto = useContext(AuthContext);
  if (!contexto)
    throw new Error("useAuth tiene que usarse dentro de <AuthProvider>");
  return contexto;
}

// A dónde va cada rol después de iniciar sesión.
export function inicioSegunRol(rol) {
  if (rol === ROLES.ADMIN) return "/admin";
  if (rol === ROLES.REFUGIO) return "/refugio";
  return "/mi-cuenta";
}
