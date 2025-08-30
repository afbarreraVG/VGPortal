const express = require('express');
const router = express.Router();
const { ObjectId } = require('mongodb');

// Middleware para verificar rol estándar
function requireAuth(req, res, next) {
    console.log('Session user:', req.session.user);
    if (!req.session.user) {
        return res.redirect('/');
    }
    next();
}

// Vista inicial: Mi Timesheet
router.get('/', requireAuth, async (req, res) => {
    const usuarioId = req.session.user._id.toString();
    let proyectos = [];
    let userWithRole = { ...req.session.user };
    if (userWithRole.role) {
        const rol = await req.app.locals.db.collection('roles').findOne({ _id: new ObjectId(userWithRole.role) });
        if (rol) {
            userWithRole.rol_obj = rol;
            userWithRole.role_nombre = rol.nombre;
        }
    }
    if (userWithRole.role_nombre === 'Estandar') {
        // Solo proyectos asignados
        const asignaciones = await req.app.locals.db.collection('asignaciones').find({ usuario_id: usuarioId }).toArray();
        const proyectosIds = asignaciones.map(a => a.proyecto_id);
        proyectos = await req.app.locals.db.collection('projects').find({ _id: { $in: proyectosIds.map(id => new ObjectId(id)) } }).toArray();
        // Si no tiene proyectos asignados, agregar uno de prueba
        if (!proyectos || proyectos.length === 0) {
            proyectos = [{
                _id: 'demo1',
                nombre: 'Proyecto de prueba',
                codigo: 'PRUEBA',
                descripcion: 'Proyecto demo para captura de tiempos',
            }];
        }
    } else {
        // Todos los proyectos para otros roles
        proyectos = await req.app.locals.db.collection('projects').find().toArray();
        // Si no hay proyectos, agregar uno de prueba
        if (!proyectos || proyectos.length === 0) {
            proyectos = [{
                _id: 'demo1',
                nombre: 'Proyecto de prueba',
                codigo: 'PRUEBA',
                descripcion: 'Proyecto demo para captura de tiempos',
            }];
        }
    }
    // Buscar timesheets del usuario
    const timesheets = await req.app.locals.db.collection('timesheets').find({ usuario_id: usuarioId }).toArray();
    // Serializar datos para JS solo si existen
    let proyectosJS = '[]';
    let usuarioJS = '{}';
    try {
        proyectosJS = JSON.stringify(proyectos);
    } catch(e) {}
    try {
        usuarioJS = JSON.stringify(userWithRole);
    } catch(e) {}
    res.render('timesheet', { proyectos, timesheets, usuario: userWithRole, user: userWithRole, proyectosJS, usuarioJS });
});

// ...más rutas para guardar/enviar timesheet, validaciones, etc.

// Ruta para enviar timesheet
router.post('/enviar', requireAuth, async (req, res) => {
    // Aquí puedes agregar la lógica para procesar el envío de horas
    // Por ahora solo redirige a la vista de timesheet
    res.redirect('/timesheet');
});

module.exports = router;
