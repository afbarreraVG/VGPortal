const express = require('express');
const router = express.Router();
const { ObjectId } = require('mongodb');

// EVM calculation helpers
function calculateEVM(project, milestones, timesheets, expenses, revenues) {
    // BAC
    const BAC = project.budget_total || 0;
    // PV: Suma de % planificado de hitos hasta hoy * BAC
    const today = new Date();
    let PV = 0, EV = 0, AC = 0;
    milestones.forEach(m => {
        if (m.fecha_plan && new Date(m.fecha_plan) <= today) {
            PV += (m.porcentaje_valor_plan || 0) * BAC / 100;
        }
        if (m.fecha_real && new Date(m.fecha_real) <= today) {
            EV += (m.porcentaje_valor_plan || 0) * BAC / 100;
        }
    });
    // AC: Suma de gastos + tiempos imputados
    expenses.forEach(e => { AC += e.monto || 0; });
    timesheets.forEach(t => { AC += (t.horas || 0) * (t.tarifa || 0); });
    // Ingresos
    const totalIngresos = revenues.reduce((sum, r) => sum + (r.monto || 0), 0);
    // KPIs
    const CPI = AC ? EV / AC : 0;
    const SPI = PV ? EV / PV : 0;
    const CV = EV - AC;
    const SV = EV - PV;
    const diasTranscurridos = Math.max(1, (today - new Date(project.fecha_inicio_plan)) / (1000*60*60*24));
    const BurnRate = AC / diasTranscurridos;
    const EAC = AC ? BAC / CPI : BAC;
    const ETC = EAC - AC;
    const TCPI = (BAC - EV) / (BAC - AC);
    const margen_actual = totalIngresos ? (totalIngresos - AC) / totalIngresos : 0;
    const avance_plan = PV ? PV / BAC : 0;
    const avance_real = EV ? EV / BAC : 0;
    const desviacion_dias = project.fecha_fin_real && project.fecha_fin_plan ?
        (new Date(project.fecha_fin_real) - new Date(project.fecha_fin_plan)) / (1000*60*60*24) : 0;
    return {
        BAC, PV, EV, AC, CPI, SPI, CV, SV, BurnRate, EAC, ETC, TCPI, margen_actual, avance_plan, avance_real, desviacion_dias
    };
}

module.exports = (db) => {
    // List projects with KPIs
    router.get('/', async (req, res) => {
        const projects = await db.collection('projects').find().toArray();
        const results = [];
        for (const project of projects) {
            const milestones = await db.collection('milestones').find({ project_id: project._id.toString() }).toArray();
            const timesheets = await db.collection('timesheets').find({ project_id: project._id.toString() }).toArray();
            const expenses = await db.collection('expenses').find({ project_id: project._id.toString() }).toArray();
            const revenues = await db.collection('revenues').find({ project_id: project._id.toString() }).toArray();
            const kpi = calculateEVM(project, milestones, timesheets, expenses, revenues);
            results.push({ ...project, kpi });
        }
        res.json(results);
    });
    // Editar proyecto (GET)
    router.get('/edit/:id', async (req, res) => {
        if (!req.session.user) return res.redirect('/');
        const id = req.params.id;
        let project;
        try {
            project = await req.app.locals.db.collection('projects').findOne({ _id: new ObjectId(id) });
        } catch (e) {
            project = await req.app.locals.db.collection('projects').findOne({ _id: id });
        }
        if (!project) return res.status(404).send('Proyecto no encontrado');
        res.render('project_edit', { project });
    });

    // Editar proyecto (POST)
    router.post('/edit/:id', async (req, res) => {
        if (!req.session.user) return res.redirect('/');
        const id = req.params.id;
        const data = req.body;
        const budget_total = parseFloat(data.budget_total || 0);
        const margen_objetivo = parseFloat(data.margen_objetivo || 0);
        let valor_ganado = 0;
        if (budget_total && margen_objetivo) {
            valor_ganado = budget_total * (margen_objetivo / 100);
        }
        await req.app.locals.db.collection('projects').updateOne(
            { _id: new ObjectId(id) },
            { $set: { ...data, budget_total, margen_objetivo, valor_ganado } }
        );
        res.redirect('/projects');
    });

    // Eliminar proyecto
    router.post('/delete/:id', async (req, res) => {
        if (!req.session.user) return res.redirect('/');
        const id = req.params.id;
        await req.app.locals.db.collection('projects').deleteOne({ _id: new ObjectId(id) });
        res.redirect('/projects');
    });

    return router;
};

module.exports.calculateEVM = calculateEVM;
