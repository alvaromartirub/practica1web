// Formulario de login (semana 11: LoginPage). signIn guarda el token; useNavigate lleva al usuario
// a donde iba (o a la lista). Muestra el error de credenciales y los errores de validación.
import { useState, useContext } from "react";
import { Navigate, useLocation, useNavigate } from "react-router";
import { messageFor, getFieldErrors } from "../api/client";
import { AuthContext } from "../AuthContext";

export default function LoginPage() {
  const { isLoggedIn, signIn, sessionExpired } = useContext(AuthContext);
  const navigate = useNavigate();
  const location = useLocation();
  const from = location.state?.from;
  // Solo se redirige a rutas internas de la app (empiezan por "/" y no por "//").
  const destino = typeof from === "string" && from.startsWith("/") && !from.startsWith("//") ? from : "/";

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [fieldErrors, setFieldErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);

  if (isLoggedIn) return <Navigate to={destino} replace />;

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setFieldErrors({});
    setSubmitting(true);
    try {
      await signIn(email, password);
      navigate(destino, { replace: true });
    } catch (e) {
      if (e.response?.status === 401) setError("Correo o contraseña incorrectos");
      else {
        if (e.response?.status === 400) setFieldErrors(getFieldErrors(e));
        setError(messageFor(e));
      }
      setSubmitting(false);
    }
  }

  return (
    <section className="login">
      <h1>Entrar</h1>
      {sessionExpired && (
        <p role="status" className="state state-error">
          Tu sesión ha caducado. Vuelve a entrar.
        </p>
      )}
      <form className="form" onSubmit={handleSubmit} noValidate>
        {error && (
          <p role="alert" className="state state-error">
            {error}
          </p>
        )}
        <div className="field">
          <label htmlFor="email">Correo electrónico</label>
          <input
            id="email"
            type="email"
            autoComplete="username"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            aria-invalid={fieldErrors.email ? "true" : undefined}
            aria-describedby={fieldErrors.email ? "email-error" : undefined}
          />
          {fieldErrors.email && (
            <p id="email-error" className="field-error">
              {fieldErrors.email}
            </p>
          )}
        </div>
        <div className="field">
          <label htmlFor="password">Contraseña</label>
          <input
            id="password"
            type="password"
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            aria-invalid={fieldErrors.password ? "true" : undefined}
            aria-describedby={fieldErrors.password ? "password-error" : undefined}
          />
          {fieldErrors.password && (
            <p id="password-error" className="field-error">
              {fieldErrors.password}
            </p>
          )}
        </div>
        <button type="submit" className="btn btn-primary" disabled={submitting}>
          {submitting ? "Entrando…" : "Entrar"}
        </button>
      </form>
    </section>
  );
}
