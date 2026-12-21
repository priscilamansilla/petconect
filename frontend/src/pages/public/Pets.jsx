import { useEffect, useRef, useState } from 'react';
import { Alert, Container, Spinner } from 'react-bootstrap';
import PetFilters from '../../components/pets/PetFilters';
import PetGrid from '../../components/pets/PetGrid';
import { usePets } from '../../context/PetContext';

const SIN_FILTROS = {
  texto: '',
  especie: '',
  tamano: '',
  rangoEdad: '',
  sexo: '',
  ciudad: '',
  estado: '',
};

// Cuánto se espera antes de consultar al servidor. Sirve sobre todo para el
// buscador por texto: sin esto se mandaría una petición por cada tecla.
const ESPERA_MS = 250;

export default function Pets() {
  const { buscarMascotas } = usePets();

  const [filtros, setFiltros] = useState(SIN_FILTROS);
  const [resultados, setResultados] = useState([]);
  const [buscando, setBuscando] = useState(true);
  const [error, setError] = useState('');
  const [huboPrimeraCarga, setHuboPrimeraCarga] = useState(false);

  // Número de la última búsqueda pedida. Si una respuesta llega tarde y
  // mientras tanto salió otra, se descarta: si no, un filtro viejo podría
  // pisar el resultado del nuevo.
  const ultimoPedido = useRef(0);

  // RN17: los filtros se aplican todos juntos, y los aplica el servidor.
  useEffect(() => {
    const temporizador = setTimeout(async () => {
      const mio = ultimoPedido.current + 1;
      ultimoPedido.current = mio;
      setBuscando(true);

      const resultado = await buscarMascotas(filtros);
      if (mio !== ultimoPedido.current) return;

      if (resultado.ok) {
        setResultados(resultado.mascotas);
        setError('');
      } else {
        setResultados([]);
        setError(resultado.error);
      }
      setBuscando(false);
      setHuboPrimeraCarga(true);
    }, ESPERA_MS);

    return () => clearTimeout(temporizador);
    // Solo depende de los filtros. No hace falta escuchar la lista general de
    // mascotas: esta pantalla se vuelve a montar cada vez que se entra, así
    // que al volver desde otra sección ya consulta de nuevo.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filtros]);

  return (
    <Container className="py-5">
      <h1 className="h2 mb-1">Mascotas en adopción</h1>
      <p className="text-body-secondary mb-4">
        Usá los filtros para encontrar la que mejor se adapta a tu casa y a tu
        rutina.
      </p>

      <PetFilters
        filtros={filtros}
        onCambiar={setFiltros}
        onLimpiar={() => setFiltros(SIN_FILTROS)}
        resultados={resultados.length}
      />

      {error && (
        <Alert variant="danger" className="mt-3">
          {error}
        </Alert>
      )}

      {!huboPrimeraCarga && buscando ? (
        <div className="text-center py-5">
          <Spinner animation="border" role="status" variant="success">
            <span className="visually-hidden">Buscando mascotas...</span>
          </Spinner>
        </div>
      ) : (
        !error && (
          <PetGrid
            mascotas={resultados}
            vacio="No encontramos mascotas con esos filtros. Probá quitando alguno."
          />
        )
      )}
    </Container>
  );
}
