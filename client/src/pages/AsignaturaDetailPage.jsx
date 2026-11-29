// Detalle de una asignatura. useParams lee el id de la URL y useFetch vuelve a pedir los datos
// cuando el id cambia (semana 11: [id] en las dependencias).
import { useContext, useState } from "react";
import { Link, useNavigate, useParams } from "react-router";
import { deleteAsignatura, getAsignatura } from "../api/asignaturas";
import { messageFor } from "../api/client";
import { AuthContext } from "../AuthContext";
import { AREAS } from "../components/AsignaturaFilters";
import { ErrorMessage, Loading } from "../components/Feedback";
import useFetch from "../hooks/useFetch";
import { ownsOrAdmin } from "../lib/permissions";

export default function AsignaturaDetailPage() {
  const { id } = useParams();
  const { user } = useContext(AuthContext);
  const navigate = useNavigate();
  const { data: asignatura, loading, error, reload } = useFetch(() => getAsignatura(id), [id]);
  const [errorAccion, setErrorAccion] = useState("");

  async function handleDelete() {
    if (!window.confirm(`¿Borrar la asignatura «${asignatura.nombre}»?`)) return;
    try {
      await deleteAsignatura(asignatura.id);
      navigate("/", { state: { message: `Asignatura «${asignatura.nombre}» borrada.` } });
    } catch (e) {
      setErrorAccion(messageFor(e));
    }
  }

  if (loading) return <Loading />;
  if (error) {
    return (
      <section>
        <ErrorMessage error={error} onRetry={error.response?.status === 404 ? undefined : reload} />
        <p>
          <Link to="/">Volver a la lista</Link>
        </p>
      </section>
    );
  }

  const area = AREAS.find((a) => a.value === asignatura.area)?.label ?? asignatura.area;
  return (
    <section>
      <p>
        <Link to="/">← Volver a la lista</Link>
      </p>
      <h1>{asignatura.nombre}</h1>
      <dl className="detail card">
        <div>
          <dt>Créditos</dt>
          <dd>{asignatura.creditos}</dd>
        </div>
        <div>
          <dt>Curso</dt>
          <dd>{asignatura.curso}º</dd>
        </div>
        <div>
          <dt>Área</dt>
          <dd>{area}</dd>
        </div>
        <div>
          <dt>Tipo</dt>
          <dd>{asignatura.obligatoria ? "Obligatoria" : "Optativa"}</dd>
        </div>
        <div>
          <dt>Creada el</dt>
          <dd>{new Date(asignatura.createdAt).toLocaleDateString("es-ES")}</dd>
        </div>
      </dl>
      {errorAccion && (
        <p role="alert" className="state state-error">
          {errorAccion}
        </p>
      )}
      {ownsOrAdmin(user, asignatura) && (
        <div className="acciones">
          <Link className="btn btn-primary" to={`/asignaturas/${asignatura.id}/editar`}>
            Editar
          </Link>
          <button type="button" className="btn btn-danger" onClick={handleDelete}>
            Borrar
          </button>
        </div>
      )}
    </section>
  );
}
