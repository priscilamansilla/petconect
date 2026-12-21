// Responsable: Juana Romero
//
// Favoritos de cada adoptante (RN18). Un favorito es simplemente el par
// { usuarioId, mascotaId }: no tiene id propio porque la combinación de los
// dos ya es única.
//
// El usuarioId NUNCA llega en la petición: sale del token. Si viniera del
// cuerpo o de la URL, cualquiera podría leer o modificar los favoritos de
// otra persona cambiando un número.

import { datosInvalidos, noEncontrado } from '../../utils/errores.js';
import { escribir, leer } from '../../utils/storage.js';

// Los ids llegan como texto en la URL, así que se normalizan a número antes
// de comparar. Si no es un número válido, es un pedido mal formado.
function idValido(valor, nombre) {
  const id = Number(valor);
  if (!Number.isSafeInteger(id) || id <= 0) {
    throw datosInvalidos(`El identificador de ${nombre} no es válido`);
  }
  return id;
}

function existeMascota(mascotaId) {
  return leer('mascotas').some((m) => Number(m.id) === mascotaId);
}

export function listar(usuarioId) {
  return leer('favoritos').filter((f) => Number(f.usuarioId) === Number(usuarioId));
}

export function agregar(usuarioId, mascotaIdCrudo) {
  const mascotaId = idValido(mascotaIdCrudo, 'la mascota');
  if (!existeMascota(mascotaId)) throw noEncontrado('No encontramos esa mascota');

  const favoritos = leer('favoritos');
  const yaEsta = favoritos.some(
    (f) => Number(f.usuarioId) === Number(usuarioId) && Number(f.mascotaId) === mascotaId,
  );
  if (yaEsta) throw datosInvalidos('Esa mascota ya está en tus favoritos');

  const favorito = { usuarioId: Number(usuarioId), mascotaId };
  escribir('favoritos', [...favoritos, favorito]);
  return favorito;
}

export function quitar(usuarioId, mascotaIdCrudo) {
  const mascotaId = idValido(mascotaIdCrudo, 'la mascota');
  const favoritos = leer('favoritos');

  const favorito = favoritos.find(
    (f) => Number(f.usuarioId) === Number(usuarioId) && Number(f.mascotaId) === mascotaId,
  );
  if (!favorito) throw noEncontrado('Esa mascota no está en tus favoritos');

  escribir(
    'favoritos',
    favoritos.filter(
      (f) => !(Number(f.usuarioId) === Number(usuarioId) && Number(f.mascotaId) === mascotaId),
    ),
  );
  return favorito;
}
