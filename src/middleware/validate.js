// Middleware reutilizable: validate(schema, origen) valida req.body o req.query con Zod.
// Si hay errores responde 400 con { errors: [{ field, message }] } (uno por incidencia).
// Si todo va bien deja los datos limpios en req.valid[origen] y llama a next().
// (Se guarda en req.valid porque en Express 5 req.query no se puede reasignar.)
function validate(schema, origen = "body") {
  return (req, res, next) => {
    const resultado = schema.safeParse(req[origen]);
    if (!resultado.success) {
      const errors = [];
      for (const issue of resultado.error.issues) {
        if (issue.code === "unrecognized_keys") {
          for (const clave of issue.keys) errors.push({ field: clave, message: "Parámetro desconocido" });
        } else {
          errors.push({ field: issue.path.join(".") || origen, message: issue.message });
        }
      }
      return res.status(400).json({ errors });
    }
    req.valid = { ...req.valid, [origen]: resultado.data };
    next();
  };
}

module.exports = { validate };
