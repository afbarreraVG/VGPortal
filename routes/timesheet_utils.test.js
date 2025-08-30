const { calcularCostoHorasAutorizadas } = require('./timesheet_utils');

describe('calcularCostoHorasAutorizadas', () => {
    it('calcula correctamente el costo de horas autorizadas para un timesheet y tarifas', () => {
        const timesheet = {
            usuario_id: 'u1',
            mes: '202508',
            detalle: [
                { dia: 1, horas_decimales: 8 },
                { dia: 2, horas_decimales: 6 },
                { dia: 3, horas_decimales: 4 }
            ]
        };
        const tarifas = [
            { usuario_id: 'u1', costo_hora: 10, vigencia_desde: '2025-08-01' },
            { usuario_id: 'u1', costo_hora: 12, vigencia_desde: '2025-08-03' }
        ];
        // Día 1 y 2 usan tarifa 10, día 3 usa tarifa 12
        const costo = calcularCostoHorasAutorizadas(timesheet, tarifas);
        expect(costo).toBe(8*10 + 6*10 + 4*12);
    });

    it('ignora días sin tarifa vigente', () => {
        const timesheet = {
            usuario_id: 'u2',
            mes: '202508',
            detalle: [
                { dia: 1, horas_decimales: 8 },
                { dia: 2, horas_decimales: 6 }
            ]
        };
        const tarifas = [
            { usuario_id: 'u2', costo_hora: 15, vigencia_desde: '2025-08-02' }
        ];
        // Día 1 no tiene tarifa vigente
        const costo = calcularCostoHorasAutorizadas(timesheet, tarifas);
        expect(costo).toBe(6*15);
    });
});
