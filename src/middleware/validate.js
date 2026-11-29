// src/middleware/validate.js — middleware reutilizable de validación con Zod.
// validate(schema, origen) valida req.body o req.query. Si hay errores responde 400 con
// { errors: [{ field, message }] } (una incidencia por campo). Si todo va bien deja los datos
// limpios en req.valid[origen] (z.object descarta los campos desconocidos) y llama a next().
// Se guarda en req.valid porque en Express 5 req.query no se puede reasignar.
function validate(schema, origen = "body") {
  return (req, res, next) => {
    const parsed = schema.safeParse(req[origen]);
    if (!parsed.success) {
      const errors = [];
      for (const issue of parsed.error.issues) {
        if (issue.code === "unrecognized_keys") {
          for (const clave of issue.keys) errors.push({ field: clave, message: "Parámetro desconocido" });
        } else {
          errors.push({ field: issue.path.join(".") || origen, message: issue.message });
        }
      }
      return res.status(400).json({ errors });
    }
    req.valid = { ...req.valid, [origen]: parsed.data };
    next();
  };
}

module.exports = { validate };
