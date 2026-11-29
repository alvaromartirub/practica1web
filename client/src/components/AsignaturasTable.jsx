// Tabla de asignaturas: semántica de tabla (caption, th scope), clave estable en cada fila y columna
// de acciones de ancho fijo (con o sin botones de editar y borrar, la tabla no se mueve).
import { useContext } from "react";
import { Link } from "react-router";
import { AuthContext } from "../AuthContext";
import { ownsOrAdmin } from "../lib/permissions";
import { AREAS } from "./AsignaturaFilters";

const nombreArea = (valor) => AREAS.find((area) => area.value === valor)?.label ?? valor;

export default function AsignaturasTable({ items, onDelete }) {
  const { user } = useContext(AuthContext);

  return (
    <div className="table-wrap">
      <table className="asignaturas-table">
        <caption className="sr-only">Lista de asignaturas</caption>
        <thead>
          <tr>
            <th scope="col">Nombre</th>
            <th scope="col">Créditos</th>
            <th scope="col">Curso</th>
            <th scope="col">Área</th>
            <th scope="col">Tipo</th>
            <th scope="col" className="col-acciones">
              Acciones
            </th>
          </tr>
        </thead>
        <tbody>
          {items.map((asignatura) => (
            <tr key={asignatura.id}>
              <th scope="row">
                <Link to={`/asignaturas/${asignatura.id}`}>{asignatura.nombre}</Link>
              </th>
              <td>{asignatura.creditos}</td>
              <td>{asignatura.curso}º</td>
              <td>{nombreArea(asignatura.area)}</td>
              <td>
                <span className={asignatura.obligatoria ? "badge badge-obligatoria" : "badge badge-optativa"}>
                  {asignatura.obligatoria ? "Obligatoria" : "Optativa"}
                </span>
              </td>
              <td className="col-acciones">
                <div className="acciones">
                  <Link className="btn btn-secondary" to={`/asignaturas/${asignatura.id}`}>
                    Ver
                  </Link>
                  {ownsOrAdmin(user, asignatura) && (
                    <>
                      <Link className="btn btn-secondary" to={`/asignaturas/${asignatura.id}/editar`}>
                        Editar
                      </Link>
                      <button type="button" className="btn btn-danger" onClick={() => onDelete(asignatura)}>
                        Borrar
                      </button>
                    </>
                  )}
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
