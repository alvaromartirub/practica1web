// Protected — protege una ruta (semana 11): sin sesión, redirige a /login.
// Mientras se comprueba el token guardado no se redirige, para no expulsar a quien recarga la página.
import { useContext } from "react";
import { Navigate, useLocation } from "react-router";
import { AuthContext } from "../AuthContext";

export default function Protected({ children }) {
  const { isLoggedIn, checking } = useContext(AuthContext);
  const location = useLocation();

  if (checking) return <p role="status">Comprobando la sesión…</p>;
  if (!isLoggedIn) return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  return children;
}
