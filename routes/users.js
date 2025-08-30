const express = require('express');
const router = express.Router();
const { ObjectId } = require('mongodb');


module.exports = (db) => {
    // Vista de edición de usuario
    router.get('/edit/:id', async (req, res) => {
        if (!req.session.user) {
            return res.redirect('/');
        }
        try {
            const user = await db.collection('users').findOne({ _id: new ObjectId(req.params.id) });
            const roles = await db.collection('roles').find({ estado: 'Activo', deleted_at: { $exists: false } }).toArray();
            res.render('user_edit', { currentUser: req.session.user, user, roles, error: null, success: null });
        } catch (err) {
            res.redirect('/users');
        }
    });
    // Ruta principal para mostrar usuarios y roles activos
    router.get('/', async (req, res) => {
        if (!req.session.user) {
            return res.redirect('/');
        }
        try {
            // Obtener usuarios y roles
            const users = await db.collection('users').find().toArray();
            const roles = await db.collection('roles').find({ estado: 'Activo', deleted_at: { $exists: false } }).toArray();
            // Relacionar el rol de cada usuario con el objeto de rol
            users.forEach(user => {
                user.rol_obj = roles.find(r => r._id && user.role && r._id.toString() === user.role.toString());
            });
            // Enlazar el rol del usuario logueado (asegurando ObjectId)
            let userWithRole = { ...req.session.user };
            let roleId = userWithRole.role;
            let rol = roles.find(r => r._id && roleId && r._id.toString() === roleId.toString());
            // ...existing code...
            if (rol) {
                userWithRole.rol_obj = rol;
                userWithRole.role_nombre = rol.nombre;
            } else {
                userWithRole.rol_obj = null;
                userWithRole.role_nombre = '';
            }
            // ...existing code...
                res.render('users', { user: userWithRole, users, roles, error: null, success: null });
        } catch (err) {
            console.error('Error obteniendo usuarios', err);
            // Enlazar el rol del usuario logueado aunque haya error en la consulta principal
            let userWithRole = { ...req.session.user };
            let roles = [];
            try {
                roles = await db.collection('roles').find({ estado: 'Activo', deleted_at: { $exists: false } }).toArray();
                userWithRole.rol_obj = roles.find(r => r._id && req.session.user.role && r._id.toString() === req.session.user.role.toString());
                if (userWithRole.rol_obj && userWithRole.rol_obj.nombre) {
                    userWithRole.role_nombre = userWithRole.rol_obj.nombre;
                }
            } catch (e) {}
                res.render('users', { user: userWithRole, users: [], roles, error: 'Error al cargar usuarios.', success: null });
        }
    });

    // Ruta de prueba para crear usuario y mostrar todos los usuarios
    router.get('/test', async (req, res) => {
        // Crear usuario de prueba
        await db.collection('users').insertOne({ username: 'andres.barrera@viergegroup.com', password: 'admin123', role: 'Estandar' });
        // Obtener todos los usuarios
        const users = await db.collection('users').find().toArray();
        res.json(users);
    });
    router.post('/', async (req, res) => {
        // Permitir crear usuarios solo con roles válidos y activos
    const { nombre, username, email, password, role } = req.body;
        try {
            const rol = await db.collection('roles').findOne({ _id: new ObjectId(role), estado: 'Activo', deleted_at: { $exists: false } });
            if (!rol) {
                // Reconstruir userWithRole y consultar usuarios y roles activos
                let userWithRole = { ...req.session.user };
                const roles = await db.collection('roles').find({ estado: 'Activo', deleted_at: { $exists: false } }).toArray();
                userWithRole.rol_obj = roles.find(r => r._id && req.session.user.role && r._id.toString() === req.session.user.role.toString());
                if (userWithRole.rol_obj && userWithRole.rol_obj.nombre) {
                    userWithRole.role_nombre = userWithRole.rol_obj.nombre;
                }
                const users = await db.collection('users').find().toArray();
                users.forEach(user => {
                    user.rol_obj = roles.find(r => r._id && user.role && r._id.toString() === user.role.toString());
                });
                return res.render('users', { user: userWithRole, users, roles, error: 'El rol seleccionado no existe o está inactivo.', success: null });
            }
            await db.collection('users').insertOne({ nombre, username, email, password, role: rol._id, estado: 'Activo' });
            res.redirect('/users');
        } catch (err) {
            console.error('Error creando usuario', err);
            res.redirect('/users');
        }
    });

    router.post('/update', async (req, res) => {
        if (!req.session.user) {
            return res.redirect('/');
        }
    const { id, nombre, username, email, password, role, estado } = req.body;
        try {
            // Si solo se envía id y password, actualizar solo la contraseña
            if (password && !nombre && !username && !email && !role && !estado) {
                // Validación de contraseña segura
                const strongRegex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[!@#$%^&*()_+\-=[\]{};':"\\|,.<>/?]).{8,}$/;
                if (!strongRegex.test(password)) {
                    return res.render('users', { user: req.session.user, users: await db.collection('users').find().toArray(), roles: await db.collection('roles').find({ estado: 'Activo', deleted_at: { $exists: false } }).toArray(), error: 'La contraseña no cumple los requisitos.', success: null });
                }
                await db.collection('users').updateOne({ _id: new ObjectId(id) }, { $set: { password } });
                return res.render('users', { user: req.session.user, users: await db.collection('users').find().toArray(), roles: await db.collection('roles').find({ estado: 'Activo', deleted_at: { $exists: false } }).toArray(), error: null, success: 'Contraseña actualizada correctamente.' });
            }
            // Si se envían todos los campos, actualizar todo
            const rol = await db.collection('roles').findOne({ _id: new ObjectId(role), estado: 'Activo', deleted_at: { $exists: false } });
            if (!rol) {
                // Reconstruir userWithRole y consultar usuarios y roles activos
                let userWithRole = { ...req.session.user };
                const roles = await db.collection('roles').find({ estado: 'Activo', deleted_at: { $exists: false } }).toArray();
                userWithRole.rol_obj = roles.find(r => r._id && req.session.user.role && r._id.toString() === req.session.user.role.toString());
                if (userWithRole.rol_obj && userWithRole.rol_obj.nombre) {
                    userWithRole.role_nombre = userWithRole.rol_obj.nombre;
                }
                const users = await db.collection('users').find().toArray();
                users.forEach(user => {
                    user.rol_obj = roles.find(r => r._id && user.role && r._id.toString() === user.role.toString());
                });
                return res.render('users', { user: userWithRole, users, roles, error: 'El rol seleccionado no existe o está inactivo.', success: null });
            }
            // Validación de contraseña segura
            let passwordError = null;
            if (password) {
                const strongRegex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[!@#$%^&*()_+\-=[\]{};':"\\|,.<>/?]).{8,}$/;
                if (!strongRegex.test(password)) {
                    passwordError = 'La contraseña debe tener al menos 8 caracteres, incluir mayúsculas, minúsculas, números y símbolos.';
                }
            }
            if (passwordError) {
                let userWithRole = { ...req.session.user };
                const roles = await db.collection('roles').find({ estado: 'Activo', deleted_at: { $exists: false } }).toArray();
                userWithRole.rol_obj = roles.find(r => r._id && req.session.user.role && r._id.toString() === req.session.user.role.toString());
                if (userWithRole.rol_obj && userWithRole.rol_obj.nombre) {
                    userWithRole.role_nombre = userWithRole.rol_obj.nombre;
                }
                const users = await db.collection('users').find().toArray();
                users.forEach(user => {
                    user.rol_obj = roles.find(r => r._id && user.role && r._id.toString() === user.role.toString());
                });
                return res.render('users', { user: userWithRole, users, roles, error: passwordError, success: null });
            }
            const updateDoc = { $set: { nombre, username, email, role: rol._id, estado } };
            if (password) {
                updateDoc.$set.password = password;
            }
            await db.collection('users').updateOne({ _id: new ObjectId(id) }, updateDoc);
            // Si el usuario editado es el logueado, actualizar la sesión
            if (req.session.user && req.session.user._id && req.session.user._id.toString() === id.toString()) {
                const updatedUser = await db.collection('users').findOne({ _id: new ObjectId(id) });
                req.session.user = updatedUser;
            }
            return res.render('users', { user: req.session.user, users: await db.collection('users').find().toArray(), roles: await db.collection('roles').find({ estado: 'Activo', deleted_at: { $exists: false } }).toArray(), success: 'Usuario actualizado correctamente.', error: null });
        } catch (err) {
            console.error('Error actualizando usuario', err);
            res.redirect('/users');
        }
    });

    router.post('/delete', async (req, res) => {
        if (!req.session.user) {
            return res.redirect('/');
        }
        const { id } = req.body;
        try {
            await db.collection('users').deleteOne({ _id: new ObjectId(id) });
            // Mostrar mensaje de éxito al eliminar
            const users = await db.collection('users').find().toArray();
            const roles = await db.collection('roles').find({ estado: 'Activo', deleted_at: { $exists: false } }).toArray();
            let userWithRole = { ...req.session.user };
            let roleId = userWithRole.role;
            let rol = roles.find(r => r._id && roleId && r._id.toString() === roleId.toString());
            if (rol) {
                userWithRole.rol_obj = rol;
                userWithRole.role_nombre = rol.nombre;
            } else {
                userWithRole.rol_obj = null;
                userWithRole.role_nombre = '';
            }
            res.render('users', { user: userWithRole, users, roles, success: 'Usuario eliminado correctamente.', error: null });
        } catch (err) {
            console.error('Error deleting user', err);
            res.redirect('/users');
        }
    });

    return router;
}