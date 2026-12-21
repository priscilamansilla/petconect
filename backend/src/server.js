// Responsable: Priscila Mansilla
//
// Punto de entrada: "npm start" ejecuta este archivo.

import app from './app.js';
import { PUERTO } from './config/env.js';
import { restablecerDatos } from './utils/storage.js';

// La primera vez que se clona el proyecto no existen los archivos de datos:
// se crean a partir de la semilla. Si ya existen, no se tocan.
const creadas = restablecerDatos(false);
if (creadas.length > 0) {
  console.log(`Datos iniciales creados: ${creadas.join(', ')}`);
}

app.listen(PUERTO, () => {
  console.log(`API de PETCONECT escuchando en http://localhost:${PUERTO}/api`);
});
