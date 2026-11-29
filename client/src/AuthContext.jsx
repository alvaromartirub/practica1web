// AuthContext — estado global de la sesión (L10 y semana 12).
// Expone { user, isLoggedIn, signIn, signOut, ... }; los componentes lo leen con useContext(AuthContext).
import { createContext, useCallback, useEffect, useState } from "react";
import { login, getMe } from "./api/auth";
import { setUnauthorizedHandler } from "./api/client";

export const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [token, setToken] = useState(() => localStorage.getItem("token"));
  const [user, setUser] = useState(null);
  // Si hay token guardado, hasta saber de quién es no sabemos si hay sesión.
  const [checking, setChecking] = useState(() => Boolean(localStorage.getItem("token")));
  const [sessionExpired, setSessionExpired] = useState(false);

  const signOut = useCallback(() => {
    localStorage.removeItem("token");
    setToken(null);
    setUser(null);
  }, []);

  // Un 401 en una petición con token (caducado o inválido) cierra la sesión.
  useEffect(() => {
    setUnauthorizedHandler(() => {
      signOut();
      setSessionExpired(true);
    });
  }, [signOut]);

  // Al cargar la página: si hay token, se pregunta a la API quién es para recuperar la sesión.
  useEffect(() => {
    if (!localStorage.getItem("token")) return;
    let ignore = false;
    getMe()
      .then((usuario) => {
        if (!ignore) setUser(usuario);
      })
      .catch((error) => {
        // Solo un 401 (token inválido o caducado) cierra la sesión; un fallo de red no borra el token.
        if (!ignore && error.response?.status === 401) signOut();
      })
      .finally(() => {
        if (!ignore) setChecking(false);
      });
    return () => {
      ignore = true;
    };
  }, [signOut]);

  // Lanza el error si las credenciales fallan: LoginPage lo recoge con try/catch.
  async function signIn(email, password) {
    const datos = await login(email, password);
    setToken(datos.token);
    setUser(datos.user);
    setSessionExpired(false);
  }

  const value = {
    user,
    isLoggedIn: Boolean(token && user),
    isAdmin: user?.role === "admin",
    checking,
    sessionExpired,
    signIn,
    signOut,
  };
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
