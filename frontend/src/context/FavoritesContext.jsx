import { createContext, useContext, useEffect, useRef, useState } from 'react';
import { api, ErrorApi } from '../api/cliente';
import { useAuth } from './AuthContext';

const FavoritesContext = createContext(null);

export function FavoritesProvider({ children }) {
  const { usuarioActual } = useAuth();
  const usuarioId = usuarioActual?.id ?? null;
  const [datos, setDatos] = useState({ usuarioId: null, lista: [] });
  const [cargando, setCargando] = useState(false);
  const [errorFavoritos, setErrorFavoritos] = useState('');
  const pendientes = useRef(new Set());
  const usuarioEnCurso = useRef(usuarioId);
  usuarioEnCurso.current = usuarioId;
  const favoritos = datos.usuarioId === usuarioId ? datos.lista : [];

  useEffect(() => {
    let vigente = true;
    pendientes.current = new Set();
    setDatos({ usuarioId, lista: [] });
    setErrorFavoritos('');
    setCargando(Boolean(usuarioId));
    if (usuarioId !== null) {
      api.get('/favoritos').then(
        (lista) => {
          if (vigente) setDatos({ usuarioId, lista });
        },
        (error) => {
          if (vigente) setErrorFavoritos(
            error instanceof ErrorApi ? error.message : 'No se pudieron cargar los favoritos.',
          );
        },
      ).finally(() => {
        if (vigente) setCargando(false);
      });
    }
    return () => { vigente = false; };
  }, [usuarioId]);

  function esFavorito(mascotaId) {
    return favoritos.some((f) => Number(f.mascotaId) === Number(mascotaId));
  }

  async function alternarFavorito(mascotaId) {
    const id = Number(mascotaId);
    if (usuarioId === null || cargando || pendientes.current.has(id)) return;
    const quitar = esFavorito(id);
    pendientes.current.add(id);
    setErrorFavoritos('');
    try {
      const favorito = quitar
        ? await api.borrar(`/favoritos/${id}`)
        : await api.post(`/favoritos/${id}`);
      if (usuarioEnCurso.current !== usuarioId) return;
      setDatos((actual) => {
        if (actual.usuarioId !== usuarioId) return actual;
        const sinMascota = actual.lista.filter((f) => Number(f.mascotaId) !== id);
        return { usuarioId, lista: quitar ? sinMascota : [...sinMascota, favorito] };
      });
    } catch (error) {
      if (usuarioEnCurso.current === usuarioId) {
        setErrorFavoritos(error instanceof ErrorApi ? error.message : 'No se pudo actualizar el favorito.');
      }
    } finally {
      pendientes.current.delete(id);
    }
  }

  function favoritosDelUsuario() {
    return favoritos.map((f) => Number(f.mascotaId));
  }

  return (
    <FavoritesContext.Provider value={{
      favoritos, esFavorito, alternarFavorito, favoritosDelUsuario, cargando, errorFavoritos,
    }}>
      {children}
    </FavoritesContext.Provider>
  );
}

export function useFavorites() {
  const contexto = useContext(FavoritesContext);
  if (!contexto) throw new Error('useFavorites tiene que usarse dentro de <FavoritesProvider>');
  return contexto;
}
