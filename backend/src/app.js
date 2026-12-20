// Responsable: Priscila Mansilla
//
// Arma la aplicación de Express: permisos de navegador, lectura de JSON,
// rutas y manejo de errores. No la pone a escuchar: de eso se encarga
// server.js, así la app se puede armar sin abrir un puerto.

import cors from 'cors';
import express from 'express';

import { ORIGENES_PERMITIDOS } from './config/env.js';
import { manejadorDeErrores, rutaNoEncontrada } from './middlewares/error.middleware.js';
import rutas from './routes/index.js';

const app = express();

// El frontend corre en otra dirección (otro puerto), así que el navegador
// bloquea las llamadas salvo que el servidor diga que ese origen está
// permitido. Esto es la separación frontend/backend en la práctica.
app.use(cors({ origin: ORIGENES_PERMITIDOS }));

// Deja el JSON del cuerpo de la petición en req.body.
app.use(express.json());

// Una línea por petición en la consola, para ver qué está llegando mientras
// desarrollamos y durante la demostración.
app.use((req, res, next) => {
  const inicio = Date.now();
  res.on('finish', () => {
    console.log(`${req.method} ${req.originalUrl} -> ${res.statusCode} (${Date.now() - inicio}ms)`);
  });
  next();
});

app.use('/api', rutas);

// Estos dos van últimos y en este orden.
app.use(rutaNoEncontrada);
app.use(manejadorDeErrores);

export default app;
