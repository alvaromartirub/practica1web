// Igual que ownsOrAdmin del controlador de la API, pero para decidir qué botones se muestran.
// Es solo comodidad de la interfaz: quien decide de verdad es la API (devuelve 403).
export function ownsOrAdmin(user, asignatura) {
  return Boolean(user) && (user.role === "admin" || asignatura.ownerId === user.id);
}
