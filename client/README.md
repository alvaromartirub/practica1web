# Cliente React de asignaturas · datos, navegación y estado compartido

La interfaz HTML de la práctica 1 se sustituye en la práctica 2 por una aplicación de React 19 con Vite que consume la [API de asignaturas](../api/README.md). El recorrido incluye Axios, login con JWT, estados de carga, error y vacío, navegación SPA con React Router y una sesión compartida con Context. Los conceptos son los de las semanas 10, 11 y 12 de clase (ver «Conceptos»).

Requisitos: Node 22 o superior y la API de `api/` configurada y arrancada en `http://localhost:3000` (con `npm run db:seed` aplicado).

Para preparar todo desde el principio y resolver los errores habituales, seguir [Entorno y configuración](docs/02-ENTORNO.md).

## Arranque

En una primera terminal, la API:

```text
cd api
npm ci
npm run db:create
npm run db:migrate
npm run db:seed
npm start
```

En una segunda terminal, el cliente:

```text
cd client
npm ci
npm run dev
```

Abrir `http://localhost:5173`. Vite reenvía `/api/...` a la API (`vite.config.js`), así que no hace falta más configuración. Para usar otra dirección, copiar `.env.example` a `.env` y definir `VITE_API_URL`; entonces el origen del cliente debe estar en `CORS_ORIGINS` de la API. Desde la raíz del proyecto, `npm run dev` arranca los dos a la vez.

Usuarios ficticios del seed, por ejemplo `usuario@asignaturas.test` / `Usuario1234`. El administrador es `admin@asignaturas.test` / `Admin1234`.

## Recorrido

1. [Recorrido por el código](docs/01-RECORRIDO.md).
2. [Entorno y configuración](docs/02-ENTORNO.md).

Pasos para ver la aplicación funcionar:
1. Abrir la lista sin sesión: se ven las asignaturas, filtros, orden y paginación (`pages/AsignaturasPage.jsx`).
2. Abrir «Nueva asignatura» sin sesión: la ruta protegida redirige a `/login` (`components/Protected.jsx`).
3. Entrar con `usuario@asignaturas.test`: `LoginPage` llama a `signIn` del contexto, la API devuelve el token y `AuthContext` lo guarda en estado y en `localStorage`.
4. Seguir `main.jsx` → `AuthContext.jsx` → `App.jsx` → `LoginPage.jsx`: el Provider rodea la aplicación y la cabecera, `Protected` y las páginas leen la misma sesión con `useContext`.
5. Recargar: el Provider recupera la sesión con `/auth/me`. Cerrar sesión y volver a la ruta protegida: se vuelve a login.
6. Crear una asignatura, editarla y borrarla. Solo ve «Editar» y «Borrar» el propietario o un admin, y la API vuelve a comprobarlo.
7. Entrar con un usuario que no sea el propietario e ir a `/asignaturas/<id>/editar` de otra persona: la página no deja editar.

## Conceptos

**Semana 10 · React básico**
- Un **componente** es una función que devuelve JSX; recibe datos por **props** y se divide en piezas reutilizables (`AsignaturasTable`, `Pagination`, `AsignaturaForm`).
- Las listas llevan una **key** estable (el `id` de cada asignatura).
- Los **hooks** (`useState`, `useEffect`) guardan estado y hacen efectos; `useFetch` es un hook propio (`hooks/useFetch.js`) que, con `useState` y `useEffect`, devuelve `{ data, loading, error, reload }` y se reutiliza en la lista, el resumen, el detalle y el formulario de edición; `useContext(AuthContext)` lee la sesión.

**Semana 11 · datos y navegación**
- **Axios** (`api/client.js`) centraliza la URL base, el token en cada petición y el 401. Una función por endpoint en `api/asignaturas.js` y `api/auth.js`.
- Cada pantalla gestiona tres estados: **carga**, **error** (con «Reintentar») y **vacío**.
- **React Router** define las rutas y `useParams` lee el `:id` de la URL.

**Semana 12 · estado compartido y Context**
- El estado que necesitan varios componentes sube a un padre o a un **Context**. `AuthContext` agrupa la sesión (token, usuario, `signIn`, `signOut`), no los datos de las asignaturas.
- Si la API responde 401 a una petición con token, se cierra la sesión y se avisa de que ha caducado.

## Validación

El cliente se ha comprobado a mano contra la API local y con una prueba automática de navegador (lista, filtros, paginación, login, alta, edición, borrado, 404 y vista móvil) que se ejecutó en el entorno de desarrollo y no se incluye en el repositorio. `npm run build` genera `dist/`. La instalación en Windows no se ha verificado. El token se guarda en `localStorage`: es simple, pero lo puede leer cualquier script de la página.
