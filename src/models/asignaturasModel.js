// Acceso a datos de asignaturas. Búsqueda, filtros, orden y paginación se hacen en SQL.
//
// Seguridad: los VALORES van como parámetros ($1, $2...). Los NOMBRES de columna no se
// pueden parametrizar, así que lo que manda el cliente (sort, order) solo sirve para
// ELEGIR una entrada de una lista fija: nunca se pega en el SQL.

const COLUMNAS_ORDEN = {
  nombre: "nombre COLLATE espanol",
  creditos: "creditos",
  curso: "curso",
  area: "area COLLATE espanol",
};
const DIRECCIONES = { asc: "ASC", desc: "DESC" };

// Columnas que se pueden escribir (id, owner_id y created_at no).
const COLUMNAS_ESCRIBIBLES = ["nombre", "creditos", "curso", "obligatoria", "area"];

// Escapa % _ \ para que el texto buscado se trate como texto literal en ILIKE.
function escaparLike(texto) {
  return texto.replace(/[\\%_]/g, (c) => `\\${c}`);
}

// Construye el WHERE con los filtros recibidos. Se usa para la lista, el total y las
// estadísticas, así que siempre hablan del mismo conjunto de filas.
function construirWhere({ search, area, obligatoria, curso, ownerId } = {}) {
  const condiciones = [];
  const valores = [];
  const anadir = (sql, valor) => {
    valores.push(valor);
    condiciones.push(sql.replace("?", `$${valores.length}`));
  };

  if (search) anadir("nombre ILIKE ? ESCAPE '\\'", `%${escaparLike(search)}%`);
  if (area !== undefined) anadir("area = ?", area);
  if (obligatoria !== undefined) anadir("obligatoria = ?", obligatoria);
  if (curso !== undefined) anadir("curso = ?", curso);
  if (ownerId !== undefined) anadir("owner_id = ?", ownerId);

  return { where: condiciones.length ? `WHERE ${condiciones.join(" AND ")}` : "", valores };
}

function createAsignaturasModel(db) {
  // Lista paginada. El total se cuenta con el mismo WHERE, ANTES de paginar.
  async function list({ filtros = {}, sort = "nombre", order = "asc", page = 1, limit = 10 } = {}) {
    const { where, valores } = construirWhere(filtros);
    const columna = COLUMNAS_ORDEN[sort] ?? COLUMNAS_ORDEN.nombre;
    const direccion = DIRECCIONES[order] ?? DIRECCIONES.asc;

    const totalRes = await db.query(`SELECT COUNT(*)::int AS total FROM asignaturas ${where}`, valores);

    // "id" desempata: sin él, dos filas con el mismo valor podrían cambiar de página.
    const n = valores.length;
    const itemsRes = await db.query(
      `SELECT * FROM asignaturas ${where} ORDER BY ${columna} ${direccion}, id ASC LIMIT $${n + 1} OFFSET $${n + 2}`,
      [...valores, limit, (page - 1) * limit]
    );
    return { items: itemsRes.rows, total: totalRes.rows[0].total };
  }

  return {
    list,

    // Consulta paginada por propietario: la misma lista, restringida a un owner_id.
    listByOwner(ownerId, opciones = {}) {
      return list({ ...opciones, filtros: { ...opciones.filtros, ownerId } });
    },

    async findById(id) {
      const { rows } = await db.query("SELECT * FROM asignaturas WHERE id = $1", [id]);
      return rows[0] ?? null;
    },

    async create(ownerId, datos) {
      const { rows } = await db.query(
        `INSERT INTO asignaturas (${COLUMNAS_ESCRIBIBLES.join(", ")}, owner_id)
         VALUES ($1, $2, $3, $4, $5, $6) RETURNING *`,
        [...COLUMNAS_ESCRIBIBLES.map((c) => datos[c]), ownerId]
      );
      return rows[0];
    },

    // PUT: sustituye los cinco campos.
    async replace(id, datos) {
      const { rows } = await db.query(
        `UPDATE asignaturas SET nombre = $1, creditos = $2, curso = $3, obligatoria = $4, area = $5
         WHERE id = $6 RETURNING *`,
        [...COLUMNAS_ESCRIBIBLES.map((c) => datos[c]), id]
      );
      return rows[0] ?? null;
    },

    // PATCH: cambia solo las columnas recibidas (los nombres salen de la lista fija).
    async update(id, cambios) {
      const columnas = COLUMNAS_ESCRIBIBLES.filter((c) => cambios[c] !== undefined);
      if (columnas.length === 0) return this.findById(id);
      const asignaciones = columnas.map((c, i) => `${c} = $${i + 1}`).join(", ");
      const { rows } = await db.query(
        `UPDATE asignaturas SET ${asignaciones} WHERE id = $${columnas.length + 1} RETURNING *`,
        [...columnas.map((c) => cambios[c]), id]
      );
      return rows[0] ?? null;
    },

    async remove(id) {
      const { rowCount } = await db.query("DELETE FROM asignaturas WHERE id = $1", [id]);
      return rowCount > 0;
    },

    // Consulta agregada propia: resumen con COUNT FILTER y GROUP BY, dentro del mismo alcance.
    async stats(filtros = {}) {
      const { where, valores } = construirWhere(filtros);
      const resumen = await db.query(
        `SELECT COUNT(*)::int AS total,
                COUNT(*) FILTER (WHERE obligatoria)::int AS obligatorias,
                COUNT(*) FILTER (WHERE NOT obligatoria)::int AS optativas,
                COALESCE(SUM(creditos), 0)::int AS "creditosTotales"
           FROM asignaturas ${where}`,
        valores
      );
      const porArea = await db.query(
        `SELECT area AS clave, COUNT(*)::int AS cantidad FROM asignaturas ${where} GROUP BY area ORDER BY area`,
        valores
      );
      const porCurso = await db.query(
        `SELECT curso AS clave, COUNT(*)::int AS cantidad FROM asignaturas ${where} GROUP BY curso ORDER BY curso`,
        valores
      );
      const comoObjeto = (filas) => Object.fromEntries(filas.map((f) => [f.clave, f.cantidad]));
      return { ...resumen.rows[0], porArea: comoObjeto(porArea.rows), porCurso: comoObjeto(porCurso.rows) };
    },
  };
}

module.exports = { createAsignaturasModel };
