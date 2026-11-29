// Formulario de asignatura (crear y editar). Muestra junto a cada campo el mensaje que devuelve
// la API (400 con { errors: [{ field, message }] }, generado por Zod en el servidor).
import { useEffect, useRef, useState } from "react";
import { AREAS } from "./AsignaturaFilters";

const VACIO = { nombre: "", creditos: "", curso: "", obligatoria: false, area: "" };

// Del texto del formulario a los tipos que espera la API. Un campo vacío se omite
// y la API responde "Campo obligatorio".
function aDatos(valores) {
  return {
    nombre: valores.nombre,
    creditos: valores.creditos === "" ? undefined : Number(valores.creditos),
    curso: valores.curso === "" ? undefined : Number(valores.curso),
    obligatoria: valores.obligatoria,
    area: valores.area === "" ? undefined : valores.area,
  };
}

function Campo({ id, label, error, children }) {
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      {children}
      {error && (
        <p id={`${id}-error`} className="field-error">
          {error}
        </p>
      )}
    </div>
  );
}

export default function AsignaturaForm({ initial, submitLabel, onSubmit, fieldErrors, submitError, submitting }) {
  const [valores, setValores] = useState(initial ? { ...VACIO, ...initial } : VACIO);
  const formRef = useRef(null);

  // Tras un envío con errores, el foco va al primer campo inválido.
  useEffect(() => {
    if (Object.keys(fieldErrors).length > 0) {
      formRef.current?.querySelector('[aria-invalid="true"]')?.focus();
    }
  }, [fieldErrors]);

  const set = (campo) => (e) =>
    setValores((v) => ({ ...v, [campo]: e.target.type === "checkbox" ? e.target.checked : e.target.value }));
  const props = (campo) => ({
    id: campo,
    "aria-invalid": fieldErrors[campo] ? "true" : undefined,
    "aria-describedby": fieldErrors[campo] ? `${campo}-error` : undefined,
  });

  function handleSubmit(e) {
    e.preventDefault();
    onSubmit(aDatos(valores));
  }

  return (
    <form ref={formRef} className="form" onSubmit={handleSubmit} noValidate>
      {submitError && (
        <p role="alert" className="state state-error">
          {submitError}
        </p>
      )}
      <Campo id="nombre" label="Nombre" error={fieldErrors.nombre}>
        <input type="text" value={valores.nombre} onChange={set("nombre")} {...props("nombre")} />
      </Campo>
      <Campo id="creditos" label="Créditos (1 a 12)" error={fieldErrors.creditos}>
        <input type="number" value={valores.creditos} onChange={set("creditos")} {...props("creditos")} />
      </Campo>
      <Campo id="curso" label="Curso" error={fieldErrors.curso}>
        <select value={valores.curso} onChange={set("curso")} {...props("curso")}>
          <option value="">Elige un curso</option>
          {[1, 2, 3, 4, 5].map((curso) => (
            <option key={curso} value={curso}>
              {curso}º
            </option>
          ))}
        </select>
      </Campo>
      <Campo id="area" label="Área" error={fieldErrors.area}>
        <select value={valores.area} onChange={set("area")} {...props("area")}>
          <option value="">Elige un área</option>
          {AREAS.map((area) => (
            <option key={area.value} value={area.value}>
              {area.label}
            </option>
          ))}
        </select>
      </Campo>
      <Campo id="obligatoria" label="Tipo" error={fieldErrors.obligatoria}>
        <label className="check">
          <input type="checkbox" checked={valores.obligatoria} onChange={set("obligatoria")} {...props("obligatoria")} />
          Asignatura obligatoria
        </label>
      </Campo>
      <button type="submit" className="btn btn-primary" disabled={submitting}>
        {submitting ? "Guardando…" : submitLabel}
      </button>
    </form>
  );
}
