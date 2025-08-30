const { ObjectId } = require('mongodb');

// Tarifa
// { _id, usuario_id, moneda, costo_hora, vigencia_desde, vigencia_hasta }
// Asignacion
// { _id, proyecto_id, usuario_id, desde, hasta, dedicacion_pct }
// Timesheet
// { _id, proyecto_id, usuario_id, mes, estado, detalle: [{ dia, tarea, horas_decimales, comentario }], total_horas }
// Gasto
// { _id, proyecto_id, categoria, subcategoria, fecha, monto, moneda, iva_pct, descripcion, adjuntos, estado, origen, creado_por, aprobado_por, timestamps }

function calcularCostoHorasAutorizadas(timesheet, tarifas) {
    let total = 0;
    timesheet.detalle.forEach(dia => {
        // Buscar tarifa vigente para la fecha
        const tarifa = tarifas.find(t => {
            const fecha = new Date(timesheet.mes.slice(0,4)+'-'+timesheet.mes.slice(4,6)+'-'+('0'+dia.dia).slice(-2));
            return t.usuario_id === timesheet.usuario_id &&
                new Date(t.vigencia_desde) <= fecha &&
                (!t.vigencia_hasta || new Date(t.vigencia_hasta) >= fecha);
        });
        if (tarifa) {
            total += (dia.horas_decimales || 0) * tarifa.costo_hora;
        }
    });
    return total;
}

module.exports = { calcularCostoHorasAutorizadas };
