
const express = require('express');
const router = express.Router();
router.use(express.json());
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
    const { nombre, anio, costo_usd, permisos } = req.body;
    const id = req.params.id;
    let roles = [];
    // LOG: Imprimir datos recibidos
    if (typeof process !== 'undefined' && process.stdout) {
        console.log('POST /roles_nuevo/edit/' + id + ' - req.body:', req.body);
    }
    try {
        const anioNum = parseInt(anio);
        const costo = parseFloat(costo_usd);
        // LOG: Imprimir datos de validación
        if (typeof process !== 'undefined' && process.stdout) {
            console.log('Validando:', { nombre, anio, anioNum, costo_usd, costo, permisos });
        }
        if (!nombre || !anio || !costo_usd || !permisos || isNaN(anioNum) || isNaN(costo) || anioNum < 2000 || anioNum > 2100 || costo < 0) {
            roles = await req.app.locals.db.collection('roles').find().toArray();
            let errorMsg = 'Todos los campos son obligatorios y deben ser válidos.';
            if (isNaN(anioNum) || anioNum < 2000 || anioNum > 2100) errorMsg = 'El año debe ser un número entre 2000 y 2100.';
            else if (isNaN(costo) || costo < 0) errorMsg = 'El costo debe ser un número positivo.';
            else if (!permisos) errorMsg = 'Debes seleccionar al menos un permiso.';
            // LOG: Imprimir error de validación
            if (typeof process !== 'undefined' && process.stdout) {
                console.log('Error de validación:', errorMsg);
            }
            return res.render('roles_nuevo_list', { user: req.session.user, roles, error: errorMsg });
        }
        // Validar unicidad rol + año (excluyendo el actual)
        const exists = await req.app.locals.db.collection('roles').findOne({ nombre, anio: anioNum, _id: { $ne: new ObjectId(id) } });
        if (exists) {
            roles = await req.app.locals.db.collection('roles').find().toArray();
            if (typeof process !== 'undefined' && process.stdout) {
                console.log('Error: Ya existe un rol con ese nombre y año.');
            }
            return res.render('roles_nuevo_list', { user: req.session.user, roles, error: 'Ya existe un rol con ese nombre y año.' });
        }
        // Actualizar rol
        await req.app.locals.db.collection('roles').updateOne(
            { _id: new ObjectId(id) },
            { $set: {
                nombre,
                anio: anioNum,
                costo_usd: costo,
                permisos: Array.isArray(permisos) ? permisos : [permisos],
                actualizado_por: req.session.user.username,
                updated_at: new Date()
            }}
        );
        if (typeof process !== 'undefined' && process.stdout) {
            console.log('Rol actualizado correctamente:', { id, nombre, anioNum, costo, permisos });
        }
        return res.redirect('/roles');
    } catch (err) {
        roles = await req.app.locals.db.collection('roles').find().toArray();
        if (typeof process !== 'undefined' && process.stdout) {
            console.error('Error al actualizar el rol:', err);
        }
        return res.render('roles_nuevo_list', { user: req.session.user, roles, error: 'Error al actualizar el rol.' });
    }
});
// Crear rol por año con costo USD
router.post('/create', requireAdminOrManager, async (req, res) => {
    const { nombre, anio, costo_usd, permisos } = req.body;
    if (typeof process !== 'undefined' && process.stdout) {
        console.log('POST /roles/create - req.body:', req.body);
    }
    let roles = [];
    try {
        // Validar datos
    const anioNum = parseInt(anio);
    const costo = parseFloat(costo_usd);
        if (typeof process !== 'undefined' && process.stdout) {
            console.log('Validando datos:', { nombre, anio, anioNum, costo_usd, costo, permisos });
        }
        if (!nombre || !anio || !costo_usd || !permisos || isNaN(anioNum) || isNaN(costo) || anioNum < 2000 || anioNum > 2100 || costo < 0) {
            if (typeof process !== 'undefined' && process.stdout) {
                console.log('Validación fallida:', { nombre, anio, anioNum, costo_usd, costo, permisos });
            }
            roles = await req.app.locals.db.collection('roles').find().toArray();
            let errorMsg = 'Todos los campos son obligatorios y deben ser válidos.';
            if (isNaN(anioNum) || anioNum < 2000 || anioNum > 2100) errorMsg = 'El año debe ser un número entre 2000 y 2100.';
            else if (isNaN(costo) || costo < 0) errorMsg = 'El costo debe ser un número positivo.';
            else if (!permisos) errorMsg = 'Debes seleccionar al menos un permiso.';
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
            estado: 'Activo',
            permisos: Array.isArray(permisos) ? permisos : [permisos],
            creado_por: req.session.user.username,
            created_at: new Date(),
            updated_at: new Date()
        };
        if (typeof process !== 'undefined' && process.stdout) {
            console.log('Insertando nuevo rol:', nuevoRol);
        }
    await req.app.locals.db.collection('roles').insertOne(nuevoRol);
    roles = await req.app.locals.db.collection('roles').find().toArray();
    res.render('roles_nuevo_list', { user: req.session.user, roles, success: 'Rol creado exitosamente.' });
    } catch (err) {
        if (typeof process !== 'undefined' && process.stdout) {
            console.error('Error al guardar el rol:', err);
        }
    roles = await req.app.locals.db.collection('roles').find().toArray();
    res.render('roles_nuevo', { user: req.session.user, roles, error: 'Error al guardar el rol.' });
    }
});

module.exports = router;
