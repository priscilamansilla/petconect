// Responsable: Priscila Mansilla
//
// Configuración del servidor. Sale del archivo .env, y si no existe usa los
// valores de abajo para que el proyecto arranque recién clonado.

import 'dotenv/config';

export const PUERTO = Number(process.env.PORT) || 3000;

// Con qué se firman los tokens. En un sistema real esto no tendría un valor
// por defecto y el servidor no arrancaría sin la variable.
export const SECRETO_JWT = process.env.JWT_SECRET || 'petconect-clave-de-desarrollo';

// Cuánto dura la sesión antes de que haya que volver a entrar.
export const DURACION_TOKEN = process.env.JWT_EXPIRES || '8h';

// Desde qué direcciones se acepta que llame el navegador. El frontend de Vite
// corre en el 5173 y la build servida con "npm run preview" en el 4173.
export const ORIGENES_PERMITIDOS = (
  process.env.CORS_ORIGIN || 'http://localhost:5173,http://localhost:4173'
).split(',').map((origen) => origen.trim());
