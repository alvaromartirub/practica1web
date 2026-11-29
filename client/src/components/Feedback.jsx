// Mensajes de estado reutilizables: cargando, error y vacío (semana 11: una sola rama a la vez).
import { messageFor } from "../api/client";

export function Loading({ text = "Cargando…" }) {
  return (
    <p role="status" className="state state-loading">
      {text}
    </p>
  );
}

export function ErrorMessage({ error, onRetry }) {
  return (
    <div role="alert" className="state state-error">
      <p>{messageFor(error)}</p>
      {onRetry && (
        <button type="button" className="btn btn-secondary" onClick={onRetry}>
          Reintentar
        </button>
      )}
    </div>
  );
}

export function Empty({ children }) {
  return <div className="state state-empty">{children}</div>;
}
