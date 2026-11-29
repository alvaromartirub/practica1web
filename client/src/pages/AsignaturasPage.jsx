// Lista de asignaturas: búsqueda, filtros, orden y paginación EN EL SERVIDOR (la API devuelve
// { page, limit, total, items }). Lecturas públicas; borrar solo se ofrece al dueño o a un admin.
// Presentación basada en la propuesta del agente UX/UI (AI/propuestas/ux-ui-asignaturas.jsx), revisada y corregida.
import { useEffect, useState, useContext } from "react";
import { useLocation } from "react-router";
import { deleteAsignatura, getAsignaturas } from "../api/asignaturas";
import { messageFor } from "../api/client";
import { AuthContext } from "../AuthContext";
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
  const { isLoggedIn } = useContext(AuthContext);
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

  // useFetch devuelve { data, loading, error, reload } y vuelve a pedir cuando cambia algo de la lista [...].
  const { data, loading, error, reload } = useFetch(() => getAsignaturas(params), [busqueda, filters.area, filters.curso, filters.obligatoria, filters.sort, filters.order, mine, page, limit, refreshKey]);

  // Página fuera de rango (por ejemplo tras borrar desde otra pestaña): se vuelve a la última que existe.
  useEffect(() => {
    if (data && data.items.length === 0 && data.total > 0 && page > 1) setPage(Math.ceil(data.total / limit));
  }, [data, page, limit]);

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

  const hayResultados = !error && data && data.items.length > 0;
  const sinResultados = !error && data && data.items.length === 0 && data.total === 0;

  return (
    <section className="pagina-lista" aria-labelledby="titulo-pagina">
      {/* Portada con la foto de la P1. El texto es el mismo; el h1 pasa a tener id para nombrar la sección. */}
      <header className="hero">
        <h1 id="titulo-pagina">Asignaturas</h1>
        <p>Consulta, busca y filtra las asignaturas del plan de estudios. Para crear o editar necesitas iniciar sesión.</p>
      </header>

      {/* Mensajes de acción (borrado correcto o fallido): justo bajo la portada, antes de todo lo demás,
          para que se vean sin tener que bajar hasta la tabla. */}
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

      {/* Resumen del catálogo (StatsPanel ya es una sección con nombre) */}
      <div className="bloque">
        <h2 className="bloque-titulo">Resumen del catálogo</h2>
        <StatsPanel mine={mine} refreshKey={refreshKey} />
      </div>

      {/* Listado: filtros + resultados bajo un único h2, con el total */}
      <section className="bloque" aria-labelledby="titulo-listado">
        <h2 id="titulo-listado" className="bloque-titulo">
          Listado de asignaturas
          {hayResultados && <span className="contador-total">{data.total}</span>}
        </h2>

        <AsignaturaFilters filters={filters} onChange={handleFilterChange} onReset={handleReset} />

        {/* Mientras llega una respuesta nueva se sigue mostrando la tabla anterior (atenuada):
            así la página no desaparece y reaparece en cada búsqueda. */}
        {loading && !data && <Loading />}
        {!loading && error && <ErrorMessage error={error} onRetry={reload} />}
        {sinResultados && (
          <Empty>
            <p>No hay asignaturas que coincidan con los filtros.</p>
            <button type="button" className="btn btn-secondary" onClick={handleReset}>
              Limpiar filtros
            </button>
          </Empty>
        )}
        {hayResultados && (
          <div className={loading ? "resultados cargando" : "resultados"} aria-busy={loading}>
            {/* Aviso para lectores de pantalla mientras se refresca (la tabla sigue visible) */}
            {loading && (
              <p role="status" className="sr-only">
                Actualizando resultados…
              </p>
            )}
            <AsignaturasTable items={data.items} onDelete={handleDelete} />
            <Pagination
              page={data.page}
              limit={data.limit}
              total={data.total}
              onPageChange={setPage}
              onLimitChange={(n) => {
                setLimit(n);
                setPage(1);
              }}
            />
          </div>
        )}
      </section>
    </section>
  );
}
