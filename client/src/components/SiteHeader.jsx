import { useContext } from "react";
import { Link, NavLink, useNavigate } from "react-router";
import { AuthContext } from "../AuthContext";

// Misma estructura que la página de la P1: cabecera azul con título y, debajo, barra de navegación.
export default function SiteHeader() {
  const { user, isLoggedIn, signOut } = useContext(AuthContext);
  const navigate = useNavigate();

  function handleSignOut() {
    signOut();
    navigate("/");
  }

  return (
    <>
      <header className="site-header">
        <img src="/logo_cunef.png" alt="CUNEF Universidad" width="64" height="64" />
        <div>
          <p className="site-title">
            <Link to="/">Grado en Ciencia de Datos e Inteligencia Artificial</Link>
          </p>
          <p>CUNEF Universidad · Asignaturas del plan de estudios</p>
        </div>
      </header>
      <nav className="site-nav" aria-label="Principal">
        <NavLink to="/" end>
          Asignaturas
        </NavLink>
        {isLoggedIn && <NavLink to="/asignaturas/nueva">Nueva asignatura</NavLink>}
        {isLoggedIn ? (
          <>
            <span className="user-info">
              {user.email} ({user.role === "admin" ? "admin" : "miembro"})
            </span>
            <button type="button" className="btn btn-secondary btn-sm" onClick={handleSignOut}>
              Salir
            </button>
          </>
        ) : (
          <NavLink to="/login">Entrar</NavLink>
        )}
      </nav>
    </>
  );
}
