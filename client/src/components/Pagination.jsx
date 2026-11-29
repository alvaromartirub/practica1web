// Controles de paginación. Usan el total que devuelve la API: páginas = ceil(total / limit).
const TAMANOS = [10, 25, 50];

export default function Pagination({ page, limit, total, onPageChange, onLimitChange }) {
  const totalPages = Math.max(1, Math.ceil(total / limit));
  const desde = total === 0 ? 0 : (page - 1) * limit + 1;
  const hasta = Math.min(page * limit, total);

  return (
    <nav className="pagination" aria-label="Paginación">
      <p className="pagination-info" aria-live="polite">
        {total === 0 ? "Sin resultados" : `Mostrando ${desde}–${hasta} de ${total}`} · Página {page} de {totalPages}
      </p>
      <div className="pagination-controls">
        <button type="button" className="btn btn-secondary" onClick={() => onPageChange(page - 1)} disabled={page <= 1}>
          Anterior
        </button>
        <button
          type="button"
          className="btn btn-secondary"
          onClick={() => onPageChange(page + 1)}
          disabled={page >= totalPages}
        >
          Siguiente
        </button>
        <label className="pagination-size">
          Por página
          <select value={limit} onChange={(e) => onLimitChange(Number(e.target.value))}>
            {TAMANOS.map((tamano) => (
              <option key={tamano} value={tamano}>
                {tamano}
              </option>
            ))}
          </select>
        </label>
      </div>
    </nav>
  );
}
