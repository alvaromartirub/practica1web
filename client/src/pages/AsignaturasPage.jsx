// Lista de asignaturas: búsqueda, filtros, orden y paginación EN EL SERVIDOR (la API devuelve
// { page, limit, total, items }). Lecturas públicas; borrar solo se ofrece al dueño o a un admin.
import { useEffect, useState } from "react";
import { useLocation } from "react-router";
import { deleteAsignatura, getAsignaturas } from "../api/asignaturas";
import { messageFor } from "../api/client";
import { useAuth } from "../AuthContext";
import AsignaturaFilters from "../components/AsignaturaFilters";
import AsignaturasTable from "../components/AsignaturasTable";
import { Empty, ErrorMessage, Loading } from "../components/Feedback";
import Pagination from "../components/Pagination";
import StatsPanel from "../components/StatsPanel";
import useFetch from "../hooks/useFetch";

const FILTROS_INICIALES = {
  search: "",
  area: "",
  curso: "",
  obligatoria: "",
  sort: "nombre",
  order: "asc",
  mine: false,
};

export default function AsignaturasPage() {
  const { isLoggedIn } = useAuth();
  const location = useLocation();

  const [filters, setFilters] = useState(FILTROS_INICIALES);
  const [busqueda, setBusqueda] = useState(""); // el texto buscado, aplicado con un pequeño retraso
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [refreshKey, setRefreshKey] = useState(0);
  const [mensaje, setMensaje] = useState(location.state?.message ?? "");
  const [errorAccion, setErrorAccion] = useState("");

  // "Solo mis asignaturas" solo vale con sesión.
  const mine = filters.mine && isLoggedIn;

  // Igual que en la P1: se espera 300 ms tras la última tecla antes de pedir al servidor,
  // así no se hace una petición por cada letra.
  useEffect(() => {
    const espera = setTimeout(() => {
      setBusqueda(filters.search.trim());
      setPage(1);
    }, 300);
    return () => clearTimeout(espera);
  }, [filters.search]);

  const params = {
    search: busqueda,
    area: filters.area,
    curso: filters.curso,
    obligatoria: filters.obligatoria,
    sort: filters.sort,
    order: filters.order,
    mine,
    page,
    limit,
  };
  const { data, loading, error, reload } = useFetch(() => getAsignaturas(params), [busqueda, filters.area, filters.curso, filters.obligatoria, filters.sort, filters.order, mine, page, limit, refreshKey]);

  function handleFilterChange(cambio) {
    setFilters((anteriores) => ({ ...anteriores, ...cambio }));
    if (!("search" in cambio)) setPage(1); // al escribir, la página se reinicia cuando acaba el retraso
  }

  function handleReset() {
    setFilters(FILTROS_INICIALES);
    setBusqueda("");
    setPage(1);
  }

  async function handleDelete(asignatura) {
    if (!window.confirm(`¿Borrar la asignatura «${asignatura.nombre}»?`)) return;
    setErrorAccion("");
    try {
      await deleteAsignatura(asignatura.id);
      setMensaje(`Asignatura «${asignatura.nombre}» borrada.`);
      if (data.items.length === 1 && page > 1) setPage(page - 1); // era la última de su página
      setRefreshKey((k) => k + 1);
    } catch (e) {
      setMensaje("");
      setErrorAccion(messageFor(e));
    }
  }

  return (
    <section>
      <div className="hero">
        <h1>Asignaturas</h1>
        <p>Consulta, busca y filtra las asignaturas del plan de estudios. Para crear o editar necesitas iniciar sesión.</p>
      </div>
      <StatsPanel mine={mine} refreshKey={refreshKey} />
      <AsignaturaFilters filters={filters} onChange={handleFilterChange} onReset={handleReset} />

      {mensaje && (
        <p role="status" className="state state-success">
          {mensaje}
        </p>
      )}
      {errorAccion && (
        <p role="alert" className="state state-error">
          {errorAccion}
        </p>
      )}

      {/* Mientras llega una respuesta nueva se sigue mostrando la tabla anterior (atenuada):
          así la página no desaparece y reaparece en cada búsqueda. */}
      {loading && !data && <Loading />}
      {!loading && error && <ErrorMessage error={error} onRetry={reload} />}
      {!error && data && data.items.length === 0 && data.total === 0 && (
        <Empty>
          <p>No hay asignaturas que coincidan con los filtros.</p>
          <button type="button" className="btn btn-secondary" onClick={handleReset}>
            Limpiar filtros
          </button>
        </Empty>
      )}
      {!error && data && data.items.length > 0 && (
        <div className={loading ? "resultados cargando" : "resultados"} aria-busy={loading}>
          <AsignaturasTable items={data.items} onDelete={handleDelete} />
          <Pagination page={data.page} limit={data.limit} total={data.total} onPageChange={setPage} onLimitChange={(n) => { setLimit(n); setPage(1); }} />
        </div>
      )}
    </section>
  );
}
