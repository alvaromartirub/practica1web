// src/mappers/asignaturaMapper.js — traduce entre la base de datos y el contrato HTTP.
// La tabla usa snake_case (owner_id, created_at); la API conserva camelCase (ownerId, createdAt),
// así los nombres del contrato no cambian aunque cambie el esquema SQL.

// Fila de la base de datos -> JSON que se envía al cliente.
function toApi(fila) {
  return {
    id: fila.id,
    nombre: fila.nombre,
    creditos: fila.creditos,
    curso: fila.curso,
    obligatoria: fila.obligatoria,
    area: fila.area,
    ownerId: fila.owner_id,
    createdAt: fila.created_at,
  };
}

// Cuerpo ya validado -> datos que entiende el model. Solo pasan los 5 campos del recurso:
// owner_id NUNCA se acepta del cliente.
function fromApi(cuerpo) {
  const datos = {};
  for (const campo of ["nombre", "creditos", "curso", "obligatoria", "area"]) {
    if (cuerpo[campo] !== undefined) datos[campo] = cuerpo[campo];
  }
  return datos;
}

module.exports = { toApi, fromApi };
