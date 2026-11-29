// api/asignaturas.js — una función con nombre por operación (semana 11).
import { api } from "./client";

// Quita los parámetros vacíos para no enviar "?search=&area=".
function limpiar(params) {
  return Object.fromEntries(
    Object.entries(params).filter(([, valor]) => valor !== "" && valor !== undefined && valor !== false)
  );
}

// -> { page, limit, total, items }
export async function getAsignaturas(params = {}) {
  const { data } = await api.get("/asignaturas", { params: limpiar(params) });
  return data;
}

// -> { total, obligatorias, optativas, creditosTotales, porArea, porCurso }
export async function getStats(params = {}) {
  const { data } = await api.get("/asignaturas/stats", { params: limpiar(params) });
  return data;
}

export async function getAsignatura(id) {
  const { data } = await api.get(`/asignaturas/${id}`);
  return data;
}

export async function createAsignatura(datos) {
  const { data } = await api.post("/asignaturas", datos);
  return data;
}

// PUT sustituye la asignatura entera (el formulario envía los cinco campos).
export async function replaceAsignatura(id, datos) {
  const { data } = await api.put(`/asignaturas/${id}`, datos);
  return data;
}

// PATCH cambia solo los campos enviados.
export async function updateAsignatura(id, cambios) {
  const { data } = await api.patch(`/asignaturas/${id}`, cambios);
  return data;
}

export async function deleteAsignatura(id) {
  await api.delete(`/asignaturas/${id}`);
}
