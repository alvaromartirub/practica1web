// Cliente de la aplicación de asignaturas.
// Habla con la API REST (/asignaturas) usando fetch. El buscador, los filtros y
// la ordenación los hace el SERVIDOR: aquí solo se construye la consulta
// (?search=...&area=...) y se pinta el resultado.

const API = '/asignaturas';

const NOMBRES_AREA = {
  programacion: 'Programación',
  matematicas: 'Matemáticas',
  'datos-ia': 'Datos e IA',
  sistemas: 'Sistemas',
  etica: 'Ética',
};

// ---------- Referencias al DOM ----------
const form = document.querySelector('#form-asignatura');
const tituloFormulario = document.querySelector('#titulo-formulario');
const botonCancelar = document.querySelector('#boton-cancelar');
const errorGeneral = document.querySelector('#error-general');

const buscar = document.querySelector('#buscar');
const filtroArea = document.querySelector('#filtro-area');
const filtroTipo = document.querySelector('#filtro-tipo');
const filtroCurso = document.querySelector('#filtro-curso');
const ordenCampo = document.querySelector('#orden-campo');
const ordenSentido = document.querySelector('#orden-sentido');
const botonLimpiar = document.querySelector('#limpiar');

const contador = document.querySelector('#contador');
const cargando = document.querySelector('#cargando');
const mensajeError = document.querySelector('#mensaje-error');
const vacio = document.querySelector('#vacio');
const tabla = document.querySelector('#tabla');
const lista = document.querySelector('#lista');
const aviso = document.querySelector('#aviso');

// ---------- Estado ----------
let editandoId = null; // id de la asignatura que se está editando (null = creando)
let asignaturas = []; // las asignaturas que se están mostrando
let idPorConfirmar = null; // id de la fila que está pidiendo confirmar el borrado
let peticionActual = null; // AbortController de la última petición del listado
let focoPendiente = null; // { id, accion }: botón que debe recuperar el foco tras repintar

// ---------- Cargar y pintar el listado ----------

// Construye la parte "?search=...&area=..." con los controles que tengan valor.
// URLSearchParams codifica los caracteres especiales (&, +, #, %...): sin ella,
// buscar "I&D" o "C++" rompería la consulta.
function construirConsulta() {
  const parametros = new URLSearchParams();
  const valores = [
    ['search', buscar.value.trim()],
    ['area', filtroArea.value],
    ['obligatoria', filtroTipo.value],
    ['curso', filtroCurso.value],
    ['sort', ordenCampo.value],
    ['order', ordenSentido.value],
  ];
  for (const [nombre, valor] of valores) {
    if (valor !== '') parametros.set(nombre, valor);
  }
  const texto = parametros.toString();
  return texto === '' ? '' : '?' + texto;
}

async function cargarLista() {
  idPorConfirmar = null;

  // Solo cuenta la ÚLTIMA petición: si había otra en marcha, se cancela. Así una
  // respuesta lenta de una consulta antigua nunca pisa a la más reciente.
  if (peticionActual) peticionActual.abort();
  const peticion = new AbortController();
  peticionActual = peticion;

  // Estado "cargando". La primera vez (aún no hay tabla) se ve el indicador. Después
  // la tabla se QUEDA VISIBLE, atenuada, para que no parpadee ni salte la página.
  const hayTabla = !tabla.hidden;
  cargando.hidden = hayTabla;
  tabla.parentElement.classList.toggle('recargando', hayTabla);
  tabla.setAttribute('aria-busy', 'true');
  mensajeError.hidden = true;

  try {
    const response = await fetch(API + construirConsulta(), { signal: peticion.signal });
    // fetch NO falla con un 400 o un 500: hay que comprobar response.ok.
    if (!response.ok) {
      throw new Error('El servidor respondió con el estado ' + response.status);
    }
    asignaturas = await response.json();
    pintarLista();
  } catch (error) {
    if (error.name === 'AbortError') return; // petición sustituida por otra más nueva
    mensajeError.textContent = 'No se pudo cargar el listado. ' + error.message;
    mensajeError.hidden = false;
  } finally {
    if (peticionActual === peticion) {
      peticionActual = null;
      cargando.hidden = true;
      tabla.parentElement.classList.remove('recargando');
      tabla.removeAttribute('aria-busy');
    }
  }
}

// Crea un botón de la tabla. La acción y el id van en data-accion y data-id.
function crearBoton(texto, clase, accion, id) {
  const boton = document.createElement('button');
  boton.type = 'button';
  boton.textContent = texto;
  boton.className = clase;
  boton.dataset.accion = accion;
  boton.dataset.id = id;
  return boton;
}

// Rellena SOLO la celda de acciones de una fila. Normalmente: Editar y Eliminar.
// Si se ha pulsado Eliminar en esa fila: Confirmar borrado y Cancelar.
// Así confirmar o cancelar no reconstruye el resto de la tabla.
function pintarAcciones(celda, asignatura) {
  celda.textContent = '';
  if (asignatura.id === idPorConfirmar) {
    celda.appendChild(crearBoton('Confirmar borrado', 'peligro', 'confirmar', asignatura.id));
    celda.appendChild(crearBoton('Cancelar', 'secundario', 'cancelar', asignatura.id));
  } else {
    celda.appendChild(crearBoton('Editar', 'secundario', 'editar', asignatura.id));
    celda.appendChild(crearBoton('Eliminar', 'peligro', 'eliminar', asignatura.id));
  }
}

// Busca la celda de acciones de una fila y la repinta; devuelve la celda.
function repintarAcciones(id) {
  const asignatura = asignaturas.find((a) => a.id === id);
  const celda = lista.querySelector('tr[data-id="' + id + '"] td.acciones');
  if (asignatura && celda) pintarAcciones(celda, asignatura);
  return celda;
}

// Devuelve el foco a un botón concreto (los repintados lo harían perder).
function enfocarBoton(id, accion) {
  const boton = lista.querySelector('button[data-id="' + id + '"][data-accion="' + accion + '"]');
  if (boton) boton.focus();
  return Boolean(boton);
}

function pintarLista() {
  lista.textContent = '';
  contador.textContent = asignaturas.length + ' resultados';

  // Estado "lista vacía".
  vacio.hidden = asignaturas.length !== 0;
  tabla.hidden = asignaturas.length === 0;
  if (asignaturas.length === 0) return;

  for (const asignatura of asignaturas) {
    const fila = document.createElement('tr');
    fila.dataset.id = asignatura.id;

    // Cada dato va en su celda. Se usa textContent (nunca innerHTML) para que
    // lo que escriba el usuario no se interprete como HTML.
    const datos = [
      asignatura.nombre,
      asignatura.curso + '.º',
      asignatura.creditos,
      NOMBRES_AREA[asignatura.area],
      asignatura.obligatoria ? 'Obligatoria' : 'Optativa',
    ];
    for (const dato of datos) {
      const celda = document.createElement('td');
      celda.textContent = dato;
      fila.appendChild(celda);
    }

    const acciones = document.createElement('td');
    acciones.className = 'acciones';
    pintarAcciones(acciones, asignatura);
    fila.appendChild(acciones);

    lista.appendChild(fila);
  }

  // Si una acción dejó un foco pendiente (por ejemplo, tras borrar), se restaura.
  if (focoPendiente) {
    const { id, accion } = focoPendiente;
    focoPendiente = null;
    if (!enfocarBoton(id, accion)) buscar.focus();
  }
}

// ---------- Resumen (GET /asignaturas/stats) ----------
async function cargarResumen() {
  const errorResumen = document.querySelector('#resumen-error');
  try {
    const response = await fetch(API + '/stats');
    if (!response.ok) throw new Error('estado ' + response.status);
    const datos = await response.json();
    document.querySelector('#est-total').textContent = datos.total;
    document.querySelector('#est-obligatorias').textContent = datos.obligatorias;
    document.querySelector('#est-optativas').textContent = datos.optativas;
    document.querySelector('#est-creditos').textContent = datos.creditosTotales;
    document.querySelector('#resumen-datos').hidden = false;
    errorResumen.hidden = true;
  } catch (error) {
    errorResumen.textContent = 'No se pudo cargar el resumen (' + error.message + ').';
    errorResumen.hidden = false;
  }
}

// ---------- Formulario: validación en cliente ----------

// Primera comprobación rápida, para no molestar al servidor con datos evidentes.
// La validación que manda es la del servidor (el cliente puede saltarse).
function validarFormulario() {
  const errores = {};
  const nombre = form.nombre.value.trim();
  const creditos = Number(form.creditos.value);
  const curso = Number(form.curso.value);

  if (nombre.length < 3 || nombre.length > 80) errores.nombre = 'El nombre debe tener entre 3 y 80 caracteres';
  if (!Number.isInteger(creditos) || creditos < 1 || creditos > 12) errores.creditos = 'Los créditos deben ser un entero entre 1 y 12';
  if (!Number.isInteger(curso) || curso < 1 || curso > 5) errores.curso = 'El curso debe ser un entero entre 1 y 5';
  if (form.area.value === '') errores.area = 'Elige un área';
  return errores;
}

// Escribe cada mensaje junto a su campo (<span data-campo="nombre">...).
function mostrarErrores(errores) {
  for (const span of form.querySelectorAll('.error[data-campo]')) {
    span.textContent = errores[span.dataset.campo] || '';
  }
  errorGeneral.textContent = errores.general || '';
  errorGeneral.hidden = !errores.general;
}

function leerFormulario() {
  return {
    nombre: form.nombre.value.trim(),
    creditos: Number(form.creditos.value),
    curso: Number(form.curso.value),
    area: form.area.value,
    obligatoria: form.obligatoria.checked,
  };
}

// ---------- Crear y editar ----------
form.addEventListener('submit', async (event) => {
  event.preventDefault(); // evita que el navegador recargue la página

  const erroresCliente = validarFormulario();
  mostrarErrores(erroresCliente);
  if (Object.keys(erroresCliente).length > 0) return;

  // Crear = POST /asignaturas. Editar = PUT /asignaturas/:id (sustituye todo).
  const editando = editandoId !== null;
  const url = editando ? API + '/' + editandoId : API;
  const metodo = editando ? 'PUT' : 'POST';

  try {
    const response = await fetch(url, {
      method: metodo,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(leerFormulario()),
    });

    if (response.status === 400) {
      // El servidor devuelve { errors: [{ field, message }] }: uno por campo.
      const datos = await response.json();
      const errores = {};
      for (const e of datos.errors) errores[e.field] = e.message;
      mostrarErrores(errores);
      return;
    }
    if (!response.ok) throw new Error('estado ' + response.status);

    mostrarAviso(editando ? 'Asignatura actualizada' : 'Asignatura creada');
    salirDeEdicion();
    cargarLista();
    cargarResumen();
  } catch (error) {
    mostrarErrores({ general: 'No se pudo guardar: ' + error.message });
  }
});

function empezarEdicion(asignatura) {
  editandoId = asignatura.id;
  form.nombre.value = asignatura.nombre;
  form.creditos.value = asignatura.creditos;
  form.curso.value = asignatura.curso;
  form.area.value = asignatura.area;
  form.obligatoria.checked = asignatura.obligatoria;
  tituloFormulario.textContent = 'Editar asignatura';
  botonCancelar.hidden = false;
  mostrarErrores({});
  // preventScroll evita el salto brusco que provoca enfocar el campo; después se
  // desplaza solo lo mínimo necesario para que el formulario quede a la vista.
  form.nombre.focus({ preventScroll: true });
  form.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
}

function salirDeEdicion() {
  editandoId = null;
  // Se vacía cada campo a mano.
  form.nombre.value = '';
  form.creditos.value = '';
  form.curso.value = '';
  form.area.value = '';
  form.obligatoria.checked = false;
  tituloFormulario.textContent = 'Nueva asignatura';
  botonCancelar.hidden = true;
  mostrarErrores({});
}

botonCancelar.addEventListener('click', salirDeEdicion);

// ---------- Editar y eliminar (un solo listener para toda la tabla) ----------
lista.addEventListener('click', async (event) => {
  const boton = event.target.closest('button');
  if (!boton) return;
  const id = Number(boton.dataset.id);
  const asignatura = asignaturas.find((a) => a.id === id);

  if (boton.dataset.accion === 'editar') {
    empezarEdicion(asignatura);
  }

  // Primer clic en Eliminar: SOLO esa fila pide confirmación (se repinta su celda).
  if (boton.dataset.accion === 'eliminar') {
    const anterior = idPorConfirmar;
    idPorConfirmar = id;
    if (anterior !== null) repintarAcciones(anterior);
    repintarAcciones(id);
    enfocarBoton(id, 'confirmar'); // el foco pasa al botón equivalente
  }

  if (boton.dataset.accion === 'cancelar') {
    idPorConfirmar = null;
    repintarAcciones(id);
    enfocarBoton(id, 'eliminar'); // vuelve al botón que lo abrió
  }

  // Segundo clic (Confirmar borrado): ahora sí se borra en el servidor.
  if (boton.dataset.accion === 'confirmar') {
    idPorConfirmar = null;
    // La fila va a desaparecer: el foco pasará a la siguiente (o a la anterior).
    const posicion = asignaturas.findIndex((a) => a.id === id);
    const vecina = asignaturas[posicion + 1] || asignaturas[posicion - 1];
    try {
      const response = await fetch(API + '/' + id, { method: 'DELETE' });
      if (!response.ok) throw new Error('estado ' + response.status);
      if (editandoId === id) salirDeEdicion();
      mostrarAviso('Asignatura eliminada');
      focoPendiente = vecina ? { id: vecina.id, accion: 'eliminar' } : null;
      cargarLista();
      cargarResumen();
    } catch (error) {
      mostrarAviso('No se pudo eliminar: ' + error.message);
      repintarAcciones(id);
      enfocarBoton(id, 'eliminar');
    }
  }
});

// ---------- Mensaje de aviso ----------
// Se queda visible hasta la siguiente acción (sin temporizadores).
function mostrarAviso(texto) {
  aviso.textContent = texto;
  aviso.hidden = false;
}

// ---------- Buscador y filtros ----------
// Cada cambio vuelve a pedir el listado al servidor con la nueva consulta.
// El texto espera 300 ms a que se deje de escribir (debounce): una consulta por
// pulsación sería innecesaria y haría parpadear la tabla.
let esperaBusqueda = null;
buscar.addEventListener('input', () => {
  clearTimeout(esperaBusqueda);
  esperaBusqueda = setTimeout(cargarLista, 300);
});
filtroArea.addEventListener('change', cargarLista);
filtroTipo.addEventListener('change', cargarLista);
filtroCurso.addEventListener('change', cargarLista);
ordenCampo.addEventListener('change', cargarLista);
ordenSentido.addEventListener('change', cargarLista);

botonLimpiar.addEventListener('click', () => {
  buscar.value = '';
  filtroArea.value = '';
  filtroTipo.value = '';
  filtroCurso.value = '';
  ordenCampo.value = 'nombre';
  ordenSentido.value = 'asc';
  clearTimeout(esperaBusqueda);
  cargarLista();
});

// ---------- Arranque ----------
cargarLista();
cargarResumen();
