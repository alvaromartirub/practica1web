// src/validators/schemas.js — schemas de Zod (como el del L7). Los controladores llaman a
// schema.safeParse(...) y, si falla, responden 400 con formatErrors().
const { z } = require("zod");

const AREAS = ["programacion", "matematicas", "datos-ia", "sistemas", "etica"];

// Mensaje según el fallo: campo ausente o tipo equivocado.
const falta = (tipo) => (iss) => (iss.input === undefined ? "Campo obligatorio" : `Debe ser ${tipo}`);

// Cuerpo completo (POST y PUT). Los campos desconocidos se descartan (z.object los quita).
const asignaturaSchema = z.object({
  nombre: z
    .string({ error: falta("texto") })
    .trim()
    .min(3, "Debe tener al menos 3 caracteres")
    .max(80, "Debe tener como máximo 80 caracteres"),
  creditos: z
    .number({ error: falta("un número") })
    .int("Debe ser un número entero")
    .min(1, "Debe estar entre 1 y 12")
    .max(12, "Debe estar entre 1 y 12"),
  curso: z
    .number({ error: falta("un número") })
    .int("Debe ser un número entero")
    .min(1, "Debe estar entre 1 y 5")
    .max(5, "Debe estar entre 1 y 5"),
  obligatoria: z.boolean({ error: falta("true o false") }),
  area: z.enum(AREAS, { error: (iss) => (iss.input === undefined ? "Campo obligatorio" : `Debe ser uno de: ${AREAS.join(", ")}`) }),
});

// Cuerpo parcial (PATCH): los mismos campos, todos opcionales, pero al menos uno.
const asignaturaPatchSchema = asignaturaSchema
  .partial()
  .refine((datos) => Object.keys(datos).length > 0, { error: "Envía al menos un campo para modificar" });

const registerSchema = z.object({
  email: z.string({ error: falta("texto") }).trim().toLowerCase().email("Correo no válido"),
  password: z
    .string({ error: falta("texto") })
    .min(8, "Debe tener al menos 8 caracteres")
    .refine((v) => Buffer.byteLength(v, "utf8") <= 72, "Debe tener como máximo 72 bytes"),
});

const loginSchema = z.object({
  email: z.string({ error: falta("texto") }).trim().toLowerCase().email("Correo no válido"),
  password: z.string({ error: falta("texto") }).min(1, "Campo obligatorio"),
});

// Parámetros de GET /asignaturas. strictObject: un parámetro desconocido es un error (política de P1).
const numero = (min, max) =>
  z.coerce.number({ error: "Debe ser un número" }).int("Debe ser un número entero").min(min, `Mínimo ${min}`).max(max, `Máximo ${max}`);

const listQuerySchema = z.strictObject({
  search: z.string().trim().min(1).optional(),
  area: z.enum(AREAS, { error: `Debe ser uno de: ${AREAS.join(", ")}` }).optional(),
  obligatoria: z.enum(["true", "false"], { error: "Debe ser true o false" }).transform((v) => v === "true").optional(),
  curso: numero(1, 5).optional(),
  mine: z.literal("true", { error: "Solo se admite true" }).transform(() => true).optional(),
  sort: z.enum(["nombre", "creditos", "curso", "area"], { error: "Debe ser nombre, creditos, curso o area" }).default("nombre"),
  order: z.enum(["asc", "desc"], { error: "Debe ser asc o desc" }).default("asc"),
  page: numero(1, 1000000).default(1),
  limit: numero(1, 100).default(10),
});

const statsQuerySchema = z.strictObject({
  mine: z.literal("true", { error: "Solo se admite true" }).transform(() => true).optional(),
});

module.exports = { AREAS, asignaturaSchema, asignaturaPatchSchema, registerSchema, loginSchema, listQuerySchema, statsQuerySchema };
