// src/utils/httpError.js — crea un error con código HTTP (como la semana 8).
// El controlador hace: throw httpError(404, "Subject not found")
// y el errorHandler lo convierte en la respuesta { error: "Subject not found" }.
module.exports = (status, message) => Object.assign(new Error(message), { status });
