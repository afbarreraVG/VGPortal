// models/Rol.js
const { ObjectId } = require('mongodb');

module.exports = {
  id: ObjectId,
  nombre: { type: String, required: true, unique: true },
  descripcion: String,
  estado: { type: String, enum: ['Activo', 'Inactivo'], default: 'Activo' },
  centro_costo: String,
  anio: { type: Number },
  costo_usd: { type: Number },
  creado_por: String,
  actualizado_por: String,
  created_at: Date,
  updated_at: Date,
  deleted_at: Date
};
