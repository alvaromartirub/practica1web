// api/client.js — cliente de Axios con la dirección de la API (semana 11).
// Un solo sitio para: la URL base, el token en cada petición y el 401.
import axios from "axios";

export const api = axios.create({ baseURL: import.meta.env.VITE_API_URL || "/api" });

// AuthContext registra aquí qué hacer cuando la API dice que la sesión ya no vale.
let onUnauthorized = () => {};
export function setUnauthorizedHandler(handler) {
  onUnauthorized = handler;
}

// Antes de cada petición: añade "Authorization: Bearer <token>" si hay sesión.
// El login se marca con skipAuth: un token antiguo no debe viajar al pedir uno nuevo.
api.interceptors.request.use((config) => {
  const token = localStorage.getItem("token");
  if (token && !config.skipAuth) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Al recibir la respuesta: un 401 en una petición que SÍ llevaba token significa token caducado o
// inválido -> se cierra la sesión. El error se vuelve a lanzar para que cada pantalla lo gestione.
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401 && error.config?.headers?.Authorization) {
      onUnauthorized();
    }
    return Promise.reject(error);
  }
);

// 400 de la API: { errors: [{ field, message }] } -> { nombre: "Debe tener al menos 3 caracteres", ... }
export function getFieldErrors(error) {
  const porCampo = {};
  for (const { field, message } of error.response?.data?.errors ?? []) {
    if (!(field in porCampo)) porCampo[field] = message;
  }
  return porCampo;
}

// Mensaje general según el código de respuesta (semana 11: "Axios: gestionar los errores").
export function messageFor(error) {
  if (!error.response) return "No se pudo conectar con la API";
  switch (error.response.status) {
    case 400:
      return "Revisa los datos enviados";
    case 401:
      return "Tienes que iniciar sesión";
    case 403:
      return "No tienes permiso para hacer esto";
    case 404:
      return "No se ha encontrado lo que buscas";
    default:
      return `Error ${error.response.status}`;
  }
}
