import { Link } from "react-router";

export default function NotFoundPage() {
  return (
    <section>
      <h1>Página no encontrada</h1>
      <p>La dirección que has abierto no existe.</p>
      <p>
        <Link to="/">Ir a la lista de asignaturas</Link>
      </p>
    </section>
  );
}
