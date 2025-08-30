// routes/roles.js
const express = require('express');
const router = express.Router();

// API para obtener roles activos (para AJAX en usuarios)
router.get('/api/roles/activos', async (req, res) => {
  try {
    const roles = await req.app.locals.db.collection('roles').find({ estado: 'Activo', deleted_at: { $exists: false } }).toArray();
    res.json(roles);
  } catch (err) {
    res.status(500).json([]);
  }
});

// Middleware de permisos
function requireAdminOrManager(req, res, next) {
  if (!req.session.user || !['Administrador', 'Gerente de proyectos'].includes(req.session.user.role_nombre)) {
    return res.status(403).send('Acceso denegado');
  }
  next();
}

// Listado de roles
router.get('/', requireAdminOrManager, async (req, res) => {
  try {
    // Obtener todos los roles administrados
    let roles = await req.app.locals.db.collection('roles').find({ deleted_at: { $exists: false } }).toArray();

    // Obtener todos los roles asignados a usuarios
    const usuarios = await req.app.locals.db.collection('users').find().toArray();
    const rolesUsuarios = [...new Set(usuarios.map(u => u.role))];

    // Agregar a la lista los roles que existen solo en usuarios
    for (const nombre of rolesUsuarios) {
      if (!roles.find(r => r.nombre === nombre)) {
        roles.push({
          nombre,
          estado: 'No administrado',
          tarifas: [],
          updated_at: null,
          noAdmin: true
        });
      }
    }

    // Para cada rol administrado, obtener tarifas asociadas
    for (const rol of roles) {
      if (!rol.noAdmin) {
        rol.tarifas = await req.app.locals.db.collection('tarifarol').find({ rol_id: rol._id }).toArray();
      }
    }
  // Enlazar el rol del usuario logueado
  let userWithRole = { ...req.session.user };
  if (userWithRole && userWithRole.role) {
  const { ObjectId } = require('mongodb');
  const rol = await req.app.locals.db.collection('roles').findOne({ _id: new ObjectId(userWithRole.role) });
    if (rol) {
      userWithRole.rol_obj = rol;
      userWithRole.role_nombre = rol.nombre;
    }
  }
  res.render('roles', { user: userWithRole, roles });
  } catch (err) {
    console.error('Error obteniendo roles', err);
    res.render('roles', { user: req.session.user, roles: [], error: 'Error al cargar roles.' });
  }
});

// ...aquí irán las demás rutas CRUD y utilidades

// Crear rol
router.post('/create', requireAdminOrManager, async (req, res) => {
  const { nombre, descripcion, centro_costo } = req.body;
  try {
    const exists = await req.app.locals.db.collection('roles').findOne({ nombre });
    if (exists) {
      return res.render('roles', { user: req.session.user, roles: [], error: 'El nombre de rol ya existe.' });
    }
    await req.app.locals.db.collection('roles').insertOne({
      nombre,
      descripcion,
      estado: 'Activo',
      centro_costo,
      creado_por: req.session.user.username,
      created_at: new Date(),
      updated_at: new Date()
    });
    res.redirect('/roles');
  } catch (err) {
    res.render('roles', { user: req.session.user, roles: [], error: 'Error al crear rol.' });
  }
});

// Editar rol
router.post('/edit/:id', requireAdminOrManager, async (req, res) => {
  const { nombre, descripcion, centro_costo } = req.body;
  const id = req.params.id;
  try {
    await req.app.locals.db.collection('roles').updateOne(
      { _id: new require('mongodb').ObjectId(id) },
      { $set: { nombre, descripcion, centro_costo, actualizado_por: req.session.user.username, updated_at: new Date() } }
    );
    res.redirect('/roles');
  } catch (err) {
    res.render('roles', { user: req.session.user, roles: [], error: 'Error al editar rol.' });
  }
});

// Eliminar (borrado lógico)
router.post('/delete/:id', requireAdminOrManager, async (req, res) => {
  const id = req.params.id;
  try {
    await req.app.locals.db.collection('roles').updateOne(
      { _id: new require('mongodb').ObjectId(id) },
      { $set: { deleted_at: new Date(), actualizado_por: req.session.user.username, updated_at: new Date() } }
    );
    res.redirect('/roles');
  } catch (err) {
    res.render('roles', { user: req.session.user, roles: [], error: 'Error al eliminar rol.' });
  }
});

// Restaurar rol
router.post('/restore/:id', requireAdminOrManager, async (req, res) => {
  const id = req.params.id;
  try {
    await req.app.locals.db.collection('roles').updateOne(
      { _id: new require('mongodb').ObjectId(id) },
      { $unset: { deleted_at: '' }, $set: { actualizado_por: req.session.user.username, updated_at: new Date() } }
    );
    res.redirect('/roles');
  } catch (err) {
    res.render('roles', { user: req.session.user, roles: [], error: 'Error al restaurar rol.' });
  }
});

// Activar/Inactivar rol
router.post('/toggle/:id', requireAdminOrManager, async (req, res) => {
  const id = req.params.id;
  const { estado } = req.body;
  try {
    const update = { $set: { estado, actualizado_por: req.session.user.username, updated_at: new Date() } };
    if (estado === 'Activo') {
      update.$unset = { deleted_at: '' };
    }
    await req.app.locals.db.collection('roles').updateOne(
      { _id: new require('mongodb').ObjectId(id) },
      update
    );
    res.redirect('/roles');
  } catch (err) {
    res.render('roles', { user: req.session.user, roles: [], error: 'Error al cambiar estado del rol.' });
  }
});

module.exports = router;
