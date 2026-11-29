// api/auth.js — peticiones de autenticación (semana 11).
import { api } from "./client";

// Envía las credenciales; si son correctas guarda el token en localStorage y devuelve { token, user }.
export async function login(email, password) {
  const { data } = await api.post("/auth/login", { email, password }, { skipAuth: true });
  localStorage.setItem("token", data.token);
  return data;
}

// Quién es el dueño del token. Sirve para recuperar la sesión al recargar la página.
export async function getMe() {
  const { data } = await api.get("/auth/me");
  return data;
}
