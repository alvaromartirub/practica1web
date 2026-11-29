const db = require("../db");
const { createAsignaturasModel } = require("./asignaturasModel");
const { createUsersModel } = require("./usersModel");

module.exports = {
  db,
  asignaturas: createAsignaturasModel(db),
  users: createUsersModel(db),
};
