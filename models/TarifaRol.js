// models/TarifaRol.js
const { ObjectId } = require('mongodb');

module.exports = {
  id: ObjectId,
  rol_id: { type: ObjectId, required: true },
  anio: { type: Number, required: true },
  moneda: { type: String, required: true },
  costo_hora: { type: Number, required: true, min: 0 },
  vigencia_desde: Date,
  vigencia_hasta: Date,
  notas: String,
  creado_por: String,
  updated_at: Date
};
