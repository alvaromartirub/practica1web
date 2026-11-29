// Filtros de la lista. El estado vive en AsignaturasPage (estado elevado, como L10); aquí solo se muestra.
// El filtrado y el orden los hace la API: cada cambio lanza una petición nueva.
import { useContext } from "react";
import { AuthContext } from "../AuthContext";

export const AREAS = [
  { value: "programacion", label: "Programación" },
  { value: "matematicas", label: "Matemáticas" },
  { value: "datos-ia", label: "Datos e IA" },
  { value: "sistemas", label: "Sistemas" },
  { value: "etica", label: "Ética" },
];

export default function AsignaturaFilters({ filters, onChange, onReset }) {
  const { isLoggedIn } = useContext(AuthContext);
  const set = (campo) => (e) => onChange({ [campo]: e.target.type === "checkbox" ? e.target.checked : e.target.value });

  return (
    <form className="filters" role="search" aria-label="Filtrar asignaturas" onSubmit={(e) => e.preventDefault()}>
      <label>
        Buscar por nombre
        <input type="search" value={filters.search} onChange={set("search")} placeholder="Ej.: bases de datos" />
      </label>
      <label>
        Área
        <select value={filters.area} onChange={set("area")}>
          <option value="">Todas</option>
          {AREAS.map((area) => (
            <option key={area.value} value={area.value}>
              {area.label}
            </option>
          ))}
        </select>
      </label>
      <label>
        Curso
        <select value={filters.curso} onChange={set("curso")}>
          <option value="">Todos</option>
          {[1, 2, 3, 4, 5].map((curso) => (
            <option key={curso} value={curso}>
              {curso}º
            </option>
          ))}
        </select>
      </label>
      <label>
        Tipo
        <select value={filters.obligatoria} onChange={set("obligatoria")}>
          <option value="">Todas</option>
          <option value="true">Obligatorias</option>
          <option value="false">Optativas</option>
        </select>
      </label>
      <label>
        Ordenar por
        <select value={filters.sort} onChange={set("sort")}>
          <option value="nombre">Nombre</option>
          <option value="creditos">Créditos</option>
          <option value="curso">Curso</option>
          <option value="area">Área</option>
        </select>
      </label>
      <label>
        Sentido
        <select value={filters.order} onChange={set("order")}>
          <option value="asc">Ascendente</option>
          <option value="desc">Descendente</option>
        </select>
      </label>
      {isLoggedIn && (
        <label className="check">
          <input type="checkbox" checked={filters.mine} onChange={set("mine")} />
          Solo mis asignaturas
        </label>
      )}
      <button type="button" className="btn btn-secondary" onClick={onReset}>
        Limpiar filtros
      </button>
    </form>
  );
}
