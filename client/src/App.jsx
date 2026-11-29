// App — rutas y estructura común (como L10). Las rutas de crear y editar van dentro de <Protected>.
import { Route, Routes } from "react-router";
import Protected from "./components/Protected";
import SiteFooter from "./components/SiteFooter";
import SiteHeader from "./components/SiteHeader";
import AsignaturaDetailPage from "./pages/AsignaturaDetailPage";
import AsignaturaFormPage from "./pages/AsignaturaFormPage";
import AsignaturasPage from "./pages/AsignaturasPage";
import LoginPage from "./pages/LoginPage";
import NotFoundPage from "./pages/NotFoundPage";

export default function App() {
  return (
    <>
      <a className="skip-link" href="#contenido">
        Saltar al contenido
      </a>
      <SiteHeader />
      <main id="contenido">
        <Routes>
          <Route path="/" element={<AsignaturasPage />} />
          {/* "nueva" va antes que ":id"; React Router prefiere la ruta más específica. */}
          <Route
            path="/asignaturas/nueva"
            element={
              <Protected>
                <AsignaturaFormPage mode="create" />
              </Protected>
            }
          />
          <Route path="/asignaturas/:id" element={<AsignaturaDetailPage />} />
          <Route
            path="/asignaturas/:id/editar"
            element={
              <Protected>
                <AsignaturaFormPage mode="edit" />
              </Protected>
            }
          />
          <Route path="/login" element={<LoginPage />} />
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </main>
      <SiteFooter />
    </>
  );
}
