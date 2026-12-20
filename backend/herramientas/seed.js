// Responsable: Priscila Mansilla
//
// Deja los datos como al principio: pisa src/data/*.json con la copia
// original de src/data/semilla.
//
//   npm run seed
//
// Sirve mientras probamos, y sobre todo antes de la defensa, para que la
// demostración arranque siempre desde el mismo estado.

import { restablecerDatos } from '../src/utils/storage.js';

const coleccciones = restablecerDatos(true);

console.log('Datos restablecidos:');
for (const nombre of coleccciones) {
  console.log(`  - ${nombre}.json`);
}
