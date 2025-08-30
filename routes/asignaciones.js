const express = require('express');
const router = express.Router();
const { ObjectId } = require('mongodb');

// Vista de asignaciones (GET)
router.get('/', async (req, res) => {
    console.log('Session user (asignaciones):', req.session.user);
    if (!req.session.user) return res.redirect('/');
    const proyectos = await req.app.locals.db.collection('projects').find().toArray();
    const usuarios = await req.app.locals.db.collection('users').find({ role: 'Estandar' }).toArray();
    const asignaciones = await req.app.locals.db.collection('asignaciones').find().toArray();
    // Enriquecer asignaciones con nombres
    for (const a of asignaciones) {
        const p = proyectos.find(p => p._id.toString() === a.proyecto_id);
        const u = usuarios.find(u => u._id.toString() === a.usuario_id);
        a.proyecto_nombre = p ? p.nombre : '';
        a.proyecto_codigo = p ? p.codigo : '';
        a.usuario_nombre = u ? u.username : '';
    }
    // Enviar user con rol_obj y role_nombre
    let userWithRole = { ...req.session.user };
    const roles = await req.app.locals.db.collection('roles').find({ estado: 'Activo', deleted_at: { $exists: false } }).toArray();
    let rol = roles.find(r => r._id && userWithRole.role && r._id.toString() === userWithRole.role.toString());
    if (rol) {
        userWithRole.rol_obj = rol;
        userWithRole.role_nombre = rol.nombre;
    } else {
        userWithRole.rol_obj = null;
        userWithRole.role_nombre = '';
    }
    res.render('asignaciones', { proyectos, usuarios, asignaciones, user: userWithRole });
});

// Crear asignación (POST)
router.post('/', async (req, res) => {
    if (!req.session.user || (req.session.user.role !== 'Administrador' && req.session.user.role !== 'Gerente de proyectos')) return res.status(403).send('Acceso denegado');
    const { proyecto_id, usuario_id, desde, hasta, dedicacion_pct } = req.body;
    await req.app.locals.db.collection('asignaciones').insertOne({
        proyecto_id,
        usuario_id,
        desde,
        hasta,
        dedicacion_pct: parseInt(dedicacion_pct) || 100
    });
    res.redirect('/asignaciones');
});

// Eliminar asignación (POST)
router.post('/delete/:id', async (req, res) => {
    if (!req.session.user || (req.session.user.role !== 'Administrador' && req.session.user.role !== 'Gerente de proyectos')) return res.status(403).send('Acceso denegado');
    await req.app.locals.db.collection('asignaciones').deleteOne({ _id: new ObjectId(req.params.id) });
    res.redirect('/asignaciones');
});

module.exports = router;
