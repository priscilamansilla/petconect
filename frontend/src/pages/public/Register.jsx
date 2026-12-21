import { useState } from 'react';
import { Alert, Button, Card, Col, Container, Form, Row } from 'react-bootstrap';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { CIUDADES } from '../../data/options';
import {
  email as validarEmail,
  longitudMinima,
  requerido,
  validarFormulario,
} from '../../utils/validators';

const VACIO = {
  nombre: '',
  apellido: '',
  email: '',
  password: '',
  ciudad: '',
};

export default function Register() {
  const { registrar } = useAuth();
  const navegar = useNavigate();

  const [datos, setDatos] = useState(VACIO);
  const [errores, setErrores] = useState({});
  const [errorGeneral, setErrorGeneral] = useState('');
  const [enviando, setEnviando] = useState(false);

  function cambiar(campo, valor) {
    setDatos((actual) => ({ ...actual, [campo]: valor }));
    setErrorGeneral('');
  }

  async function enviar(evento) {
    evento.preventDefault();

    const encontrados = validarFormulario({
      nombre: [() => requerido(datos.nombre, 'El nombre')],
      apellido: [() => requerido(datos.apellido, 'El apellido')],
      email: [() => validarEmail(datos.email)],
      password: [
        () => requerido(datos.password, 'La contraseña'),
        () => longitudMinima(datos.password, 4, 'La contraseña'),
      ],
      ciudad: [() => requerido(datos.ciudad, 'La ciudad')],
    });

    setErrores(encontrados);
    if (Object.keys(encontrados).length > 0) return;

    // RN01: que el correo sea único lo comprueba la API, que es la única que
    // ve todas las cuentas. Si ya existe, devuelve el mensaje y lo mostramos.
    setEnviando(true);
    const resultado = await registrar(datos);
    setEnviando(false);

    if (!resultado.ok) {
      setErrorGeneral(resultado.error);
      return;
    }

    // Queda logueada directamente y la mandamos a cargar sus preferencias,
    // que son las que alimentan el puntaje de compatibilidad.
    navegar('/perfil', { replace: true });
  }

  return (
    <Container className="py-5">
      <Row className="justify-content-center">
        <Col md={9} lg={7}>
          <Card>
            <Card.Body className="p-4">
              <h1 className="h3 mb-1">Crear una cuenta</h1>
              <p className="text-body-secondary small mb-4">
                Todos los campos son obligatorios.
              </p>

              {errorGeneral && (
                <Alert
                  variant="danger"
                  onClose={() => setErrorGeneral('')}
                  dismissible
                >
                  {errorGeneral}
                </Alert>
              )}

              <Form noValidate onSubmit={enviar}>
                <Row className="g-3">
                  <Col md={6}>
                    <Form.Group controlId="registro-nombre">
                      <Form.Label>Nombre</Form.Label>
                      <Form.Control
                        value={datos.nombre}
                        onChange={(e) => cambiar('nombre', e.target.value)}
                        isInvalid={Boolean(errores.nombre)}
                      />
                      <Form.Control.Feedback type="invalid">
                        {errores.nombre}
                      </Form.Control.Feedback>
                    </Form.Group>
                  </Col>

                  <Col md={6}>
                    <Form.Group controlId="registro-apellido">
                      <Form.Label>Apellido</Form.Label>
                      <Form.Control
                        value={datos.apellido}
                        onChange={(e) => cambiar('apellido', e.target.value)}
                        isInvalid={Boolean(errores.apellido)}
                      />
                      <Form.Control.Feedback type="invalid">
                        {errores.apellido}
                      </Form.Control.Feedback>
                    </Form.Group>
                  </Col>

                  <Col md={6}>
                    <Form.Group controlId="registro-email">
                      <Form.Label>Correo electrónico</Form.Label>
                      <Form.Control
                        type="email"
                        autoComplete="email"
                        value={datos.email}
                        onChange={(e) => cambiar('email', e.target.value)}
                        isInvalid={Boolean(errores.email)}
                      />
                      <Form.Control.Feedback type="invalid">
                        {errores.email}
                      </Form.Control.Feedback>
                    </Form.Group>
                  </Col>

                  <Col md={6}>
                    <Form.Group controlId="registro-ciudad">
                      <Form.Label>Ciudad</Form.Label>
                      <Form.Select
                        value={datos.ciudad}
                        onChange={(e) => cambiar('ciudad', e.target.value)}
                        isInvalid={Boolean(errores.ciudad)}
                      >
                        <option value="">Elegir...</option>
                        {CIUDADES.map((c) => (
                          <option key={c} value={c}>
                            {c}
                          </option>
                        ))}
                      </Form.Select>
                      <Form.Control.Feedback type="invalid">
                        {errores.ciudad}
                      </Form.Control.Feedback>
                    </Form.Group>
                  </Col>

                  <Col md={6}>
                    <Form.Group controlId="registro-password">
                      <Form.Label>Contraseña</Form.Label>
                      <Form.Control
                        type="password"
                        autoComplete="new-password"
                        value={datos.password}
                        onChange={(e) => cambiar('password', e.target.value)}
                        isInvalid={Boolean(errores.password)}
                      />
                      <Form.Control.Feedback type="invalid">
                        {errores.password}
                      </Form.Control.Feedback>
                    </Form.Group>
                  </Col>

                  <Col xs={12}>
                    <Button
                      type="submit"
                      variant="primary"
                      className="w-100"
                      disabled={enviando}
                    >
                      {enviando ? 'Creando cuenta...' : 'Crear cuenta'}
                    </Button>
                  </Col>
                </Row>
              </Form>

              <p className="text-center small mt-4 mb-0">
                ¿Ya tenés cuenta? <Link to="/ingresar">Iniciá sesión</Link>
              </p>
            </Card.Body>
          </Card>
        </Col>
      </Row>
    </Container>
  );
}
