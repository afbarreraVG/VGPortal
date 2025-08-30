
const express = require('express');
const router = express.Router();
const { ObjectId } = require('mongodb');

// Borrar rol por id
router.post('/delete/:id', requireAdminOrManager, async (req, res) => {
    const id = req.params.id;
    try {
    await req.app.locals.db.collection('roles').deleteOne({ _id: new ObjectId(id) });
    res.redirect('/roles_nuevo?view=list');
    } catch (err) {
        const roles = await req.app.locals.db.collection('roles').find().toArray();
        res.render('roles_nuevo', { user: req.session.user, roles, error: 'Error al borrar el rol.' });
    }
});

// Middleware de permisos para roles
function requireAdminOrManager(req, res, next) {
    if (!req.session.user || !['Administrador', 'Gerente de proyectos'].includes(req.session.user.role_nombre)) {
        return res.status(403).send('Acceso denegado');
    }
    next();
}

// Renderizar la vista principal del nuevo módulo Roles
router.get('/', requireAdminOrManager, async (req, res) => {
    let userWithRole = { ...req.session.user };
    if (userWithRole.role) {
        const rol = await req.app.locals.db.collection('roles').findOne({ _id: new ObjectId(userWithRole.role) });
        if (rol) {
            userWithRole.rol_obj = rol;
            userWithRole.role_nombre = rol.nombre;
        }
    }
    try {
        const roles = await req.app.locals.db.collection('roles').find().toArray();
        if (req.query.view === 'list') {
            return res.render('roles_nuevo_list', { user: userWithRole, roles });
        }
        res.render('roles_nuevo', { user: userWithRole, roles });
    } catch (err) {
        res.render('roles_nuevo', { user: userWithRole, roles: [], error: 'Error al cargar roles.' });
    }
});

// Aquí puedes agregar endpoints para CRUD si lo necesitas
// Editar rol por año y costo USD
router.post('/edit/:id', requireAdminOrManager, async (req, res) => {
    const { nombre, anio, costo_usd, estado } = req.body;
    const id = req.params.id;
    if (!nombre || !anio || !costo_usd || !estado) {
        return res.render('roles_nuevo', { user: req.session.user, roles: [], error: 'Todos los campos son obligatorios.' });
    }
    const costo = parseFloat(costo_usd);
    if (isNaN(costo) || costo < 0) {
        return res.render('roles_nuevo', { user: req.session.user, roles: [], error: 'El costo debe ser un número positivo.' });
    }
    // Validar unicidad rol + año (excluyendo el actual)
    const exists = await req.app.locals.db.collection('roles').findOne({ nombre, anio: parseInt(anio), _id: { $ne: new ObjectId(id) } });
    if (exists) {
        return res.render('roles_nuevo', { user: req.session.user, roles: [], error: 'Ya existe un rol con ese nombre y año.' });
    }
    await req.app.locals.db.collection('roles').updateOne(
        { _id: new ObjectId(id) },
        { $set: {
            nombre,
            anio: parseInt(anio),
            costo_usd: costo,
            estado,
            actualizado_por: req.session.user.username,
            updated_at: new Date()
        }}
    );
    res.redirect('/roles_nuevo');
});
// Crear rol por año con costo USD
router.post('/create', requireAdminOrManager, async (req, res) => {
    const { nombre, anio, costo_usd, estado } = req.body;
    if (typeof process !== 'undefined' && process.stdout) {
        console.log('POST /roles/create - req.body:', req.body);
    }
    let roles = [];
    try {
        // Validar datos
    const anioNum = parseInt(anio);
    const costo = parseFloat(costo_usd);
        if (typeof process !== 'undefined' && process.stdout) {
            console.log('Validando datos:', { nombre, anio, anioNum, costo_usd, costo, estado });
        }
        if (!nombre || !anio || !costo_usd || !estado || isNaN(anioNum) || isNaN(costo) || anioNum < 2000 || anioNum > 2100 || costo < 0) {
            if (typeof process !== 'undefined' && process.stdout) {
                console.log('Validación fallida:', { nombre, anio, anioNum, costo_usd, costo, estado });
            }
            roles = await req.app.locals.db.collection('roles').find().toArray();
            let errorMsg = 'Todos los campos son obligatorios y deben ser válidos.';
            if (isNaN(anioNum) || anioNum < 2000 || anioNum > 2100) errorMsg = 'El año debe ser un número entre 2000 y 2100.';
            else if (isNaN(costo) || costo < 0) errorMsg = 'El costo debe ser un número positivo.';
            return res.render('roles_nuevo', { user: req.session.user, roles, error: errorMsg });
        }
        // Validar unicidad rol + año
        const exists = await req.app.locals.db.collection('roles').findOne({ nombre, anio: anioNum });
        if (exists) {
            return res.send(`<script>alert('Ya existe un rol con ese nombre y año.'); window.location.href='/roles_nuevo?view=list';</script>`);
        }
        // Guardar rol
        const nuevoRol = {
            nombre,
            anio: anioNum,
            costo_usd: costo,
            estado,
            creado_por: req.session.user.username,
            created_at: new Date(),
            updated_at: new Date()
        };
        if (typeof process !== 'undefined' && process.stdout) {
            console.log('Insertando nuevo rol:', nuevoRol);
        }
    await req.app.locals.db.collection('roles').insertOne(nuevoRol);
    res.redirect('/roles_nuevo?view=list');
    } catch (err) {
        if (typeof process !== 'undefined' && process.stdout) {
            console.error('Error al guardar el rol:', err);
        }
    roles = await req.app.locals.db.collection('roles').find().toArray();
    res.render('roles_nuevo', { user: req.session.user, roles, error: 'Error al guardar el rol.' });
    }
});

module.exports = router;
