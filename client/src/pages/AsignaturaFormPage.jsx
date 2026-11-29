// Crear (mode="create") y editar (mode="edit") una asignatura. Las dos rutas van dentro de <Protected>.
// Editar usa PUT: el formulario envía los cinco campos. El dueño lo pone la API desde el token.
import { useContext, useState } from "react";
import { Link, useNavigate, useParams } from "react-router";
import { createAsignatura, getAsignatura, replaceAsignatura } from "../api/asignaturas";
import { messageFor, getFieldErrors } from "../api/client";
import { AuthContext } from "../AuthContext";
import AsignaturaForm from "../components/AsignaturaForm";
import { ErrorMessage, Loading } from "../components/Feedback";
import useFetch from "../hooks/useFetch";
import { ownsOrAdmin } from "../lib/permissions";

export default function AsignaturaFormPage({ mode }) {
  const { id } = useParams();
  const { user } = useContext(AuthContext);
  const navigate = useNavigate();
  const editando = mode === "edit";

  // En "create" no hay nada que cargar; en "edit" se pide la asignatura actual.
  const { data: actual, loading, error, reload } = useFetch(
    () => (editando ? getAsignatura(id) : Promise.resolve(null)),
    [editando, id]
  );
  const [fieldErrors, setFieldErrors] = useState({});
  const [submitError, setSubmitError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(datos) {
    setSubmitting(true);
    setFieldErrors({});
    setSubmitError("");
    try {
      const guardada = editando ? await replaceAsignatura(id, datos) : await createAsignatura(datos);
      navigate(`/asignaturas/${guardada.id}`);
    } catch (e) {
      if (e.response?.status === 400) setFieldErrors(getFieldErrors(e));
      setSubmitError(messageFor(e));
      setSubmitting(false);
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
  if (editando && !ownsOrAdmin(user, actual)) {
    return (
      <section>
        <p role="alert" className="state state-error">
          Solo el dueño de la asignatura o un administrador pueden editarla.
        </p>
        <p>
          <Link to={`/asignaturas/${id}`}>Volver al detalle</Link>
        </p>
      </section>
    );
  }

  return (
    <section>
      <p>
        <Link to={editando ? `/asignaturas/${id}` : "/"}>← Cancelar</Link>
      </p>
      <h1>{editando ? "Editar asignatura" : "Nueva asignatura"}</h1>
      <AsignaturaForm
        initial={actual}
        submitLabel={editando ? "Guardar cambios" : "Crear asignatura"}
        onSubmit={handleSubmit}
        fieldErrors={fieldErrors}
        submitError={submitError}
        submitting={submitting}
      />
    </section>
  );
}
