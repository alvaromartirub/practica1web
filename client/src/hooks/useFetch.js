// useFetch — hook reutilizable para cargar datos (semana 11: data, loading y error).
// Devuelve { data, loading, error, reload }. Se vuelve a ejecutar cuando cambia algo de `deps`
// (por ejemplo el id de la ruta) o al llamar a reload().
import { useCallback, useEffect, useState } from "react";

export default function useFetch(fetcher, deps = []) {
  const [state, setState] = useState({ data: null, loading: true, error: null });
  const [version, setVersion] = useState(0);

  useEffect(() => {
    let ignore = false; // si llega una respuesta vieja (el id ya cambió), se descarta
    setState((anterior) => ({ ...anterior, loading: true, error: null }));
    fetcher()
      .then((data) => {
        if (!ignore) setState({ data, loading: false, error: null });
      })
      .catch((error) => {
        if (!ignore) setState({ data: null, loading: false, error });
      });
    return () => {
      ignore = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...deps, version]);

  const reload = useCallback(() => setVersion((v) => v + 1), []);
  return { data: state.data, loading: state.loading, error: state.error, reload };
}
