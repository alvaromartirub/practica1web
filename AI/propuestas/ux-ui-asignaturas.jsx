// PROPUESTA UX/UI (no aplicada) para client/src/pages/AsignaturasPage.jsx
// Solo cambia la presentación: hooks, llamadas a la API, rutas y estados de carga/error/vacío
// son los de la versión actual. Los cambios de CSS están como comentario al final del archivo.
// Imita el diseño de public/styles.css (cabecera azul con borde naranja, tarjetas con borde superior
// turquesa, secciones con h2 + aria-labelledby como en public/asignaturas.html).
import { useEffect, useState, useContext } from "react";
import { Link, useLocation } from "react-router";
import { deleteAsignatura, getAsignaturas } from "../api/asignaturas";
import { messageFor } from "../api/client";
import { AuthContext } from "../AuthContext";
import AsignaturaFilters from "../components/AsignaturaFilters";
import AsignaturasTable from "../components/AsignaturasTable";
import { Empty, ErrorMessage, Loading } from "../components/Feedback";
import Pagination from "../components/Pagination";
import StatsPanel from "../components/StatsPanel";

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
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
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

  // Estados de la petición (semana 11): carga, error y datos. Se vuelve a pedir cuando cambia algo de la lista [...].
  // La bandera ignore descarta una respuesta antigua si los filtros cambiaron mientras llegaba.
  useEffect(() => {
    let ignore = false;
    async function load() {
      setLoading(true);
      setError(null);
      try {
        const result = await getAsignaturas(params);
        if (!ignore) setData(result);
      } catch (problem) {
        if (!ignore) {
          setData(null);
          setError(problem);
        }
      } finally {
        if (!ignore) setLoading(false);
      }
    }
    load();
    return () => {
      ignore = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [busqueda, filters.area, filters.curso, filters.obligatoria, filters.sort, filters.order, mine, page, limit, refreshKey]);

  function reload() {
    setRefreshKey((k) => k + 1);
  }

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

      {/* Resumen del catálogo, con título de sección como en public/asignaturas.html */}
      <section className="bloque" aria-labelledby="titulo-resumen">
        <h2 id="titulo-resumen" className="bloque-titulo">
          Resumen del catálogo
        </h2>
        <StatsPanel mine={mine} refreshKey={refreshKey} />
      </section>

      {/* Listado: filtros + resultados bajo un único h2, con el total y la acción principal a la vista */}
      <section className="bloque" aria-labelledby="titulo-listado">
        <div className="bloque-cabecera">
          <h2 id="titulo-listado" className="bloque-titulo">
            Listado de asignaturas
            {hayResultados && <span className="contador-total">{data.total}</span>}
          </h2>
          {isLoggedIn && (
            <Link className="btn btn-primary" to="/asignaturas/nueva">
              Nueva asignatura
            </Link>
          )}
        </div>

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

/* =====================================================================
   CAMBIOS DE CSS para client/src/index.css
   (se añaden o sustituyen las reglas indicadas; el resto queda igual).
   Los comentarios CSS van con // para no cerrar este bloque (al integrar, pasarlos a /* */).
   =====================================================================

   // --- NUEVO: secciones de la página (imita section + h2 de public/styles.css) ---
   .pagina-lista .bloque { margin-bottom: 2rem; }
   .bloque-cabecera { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 12px; margin-bottom: 12px; }
   .bloque-titulo { display: flex; align-items: center; gap: 10px; margin: 0 0 12px; font-size: 1.35rem; color: var(--primario); }
   .bloque-cabecera .bloque-titulo { margin-bottom: 0; }

   // Contador de resultados junto al título: mismo aspecto que .etiqueta--destacada de la P1
   .contador-total { display: inline-block; padding: 0 12px; border-radius: 999px; font-size: .9rem; font-weight: bold; color: #fff; background: var(--primario); }

   // --- CAMBIO: portada (hero). Se usa <header>, así que se evita el estilo global de cabecera ---
   .hero { margin-bottom: 1.5rem; padding: 2.5rem 2rem; border-radius: var(--radio); color: #fff;
           border-bottom: 4px solid var(--acento);
           background: linear-gradient(90deg, rgba(26, 31, 108, .92), rgba(26, 31, 108, .55)), url("/ia_ciencia_de_datos.jpg") center / cover; }

   // --- CAMBIO: resumen en 4 columnas (como .resumen de la P1) en vez de cajas flotantes ---
   .stats dl { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 16px; margin: 0; }
   .stats dl div { min-width: 0; padding: 16px; border-top: 4px solid var(--secundario); }
   .stats dt { font-size: .85rem; text-transform: uppercase; letter-spacing: .04em; color: var(--suave); }
   .stats dd { font-size: 1.6rem; }

   // --- CAMBIO: la zona de mensajes de acción no debe dejar hueco si está vacía ---
   .pagina-lista > .state { margin: 0 0 1rem; }

   // --- CAMBIO: tabla con cabecera azul como #tabla de la P1 y fila resaltada al hover/foco ---
   thead th { background: var(--primario); color: #fff; }
   tbody tr:hover, tbody tr:focus-within { background: var(--etiqueta-fondo); }
   tbody th a { text-decoration: none; }
   tbody th a:hover { text-decoration: underline; color: var(--acento); }

   // --- CAMBIO: filtros pegados a la tabla y estado vacío con borde discontinuo (como #vacio de la P1) ---
   .filters { margin-bottom: 12px; border-top-color: var(--secundario); }
   .state-empty { text-align: center; padding: 1.5rem; background: #fff; border: 1px dashed var(--borde); border-left: 1px dashed var(--borde); }

   // --- CAMBIO: paginación dentro de una barra, separada de la tabla ---
   .pagination { padding-top: 12px; border-top: 1px solid var(--borde); }

   // --- CAMBIO: puntos de corte responsive (768px como la P1, y 640px que ya existe) ---
   @media (max-width: 768px) {
     .stats dl { grid-template-columns: repeat(2, minmax(0, 1fr)); }
     .bloque-cabecera .btn { width: 100%; text-align: center; }
   }
   @media (max-width: 640px) {
     main { padding: 16px; }
     .hero { padding: 1.5rem 1rem; }
     .col-acciones { width: auto; white-space: normal; }
     .pagination { justify-content: center; }
     .pagination-controls { justify-content: center; }
   }

   // --- NUEVO: respeta a quien reduce el movimiento (igual que la P1) ---
   @media (prefers-reduced-motion: reduce) { * { transition: none !important; animation: none !important; } }

   ===================================================================== */
