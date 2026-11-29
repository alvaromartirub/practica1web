// Resumen de /asignaturas/stats. Respeta el mismo alcance que la lista (?mine=true).
import { getStats } from "../api/asignaturas";
import useFetch from "../hooks/useFetch";
import { ErrorMessage, Loading } from "./Feedback";

export default function StatsPanel({ mine, refreshKey }) {
  const { data, loading, error, reload } = useFetch(() => getStats({ mine }), [mine, refreshKey]);

  if (loading) return <Loading text="Cargando resumen…" />;
  if (error) return <ErrorMessage error={error} onRetry={reload} />;

  return (
    <section className="stats" aria-label="Resumen">
      <dl>
        <div>
          <dt>Asignaturas</dt>
          <dd>{data.total}</dd>
        </div>
        <div>
          <dt>Obligatorias</dt>
          <dd>{data.obligatorias}</dd>
        </div>
        <div>
          <dt>Optativas</dt>
          <dd>{data.optativas}</dd>
        </div>
        <div>
          <dt>Créditos</dt>
          <dd>{data.creditosTotales}</dd>
        </div>
      </dl>
    </section>
  );
}
