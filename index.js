const express = require('express');
const bodyParser = require('body-parser');
const session = require('express-session');
const MongoStore = require('connect-mongo');
const { MongoClient, ObjectId } = require('mongodb');

const app = express();
const port = 3000;

// Configuración de MongoDB
const url = 'mongodb://localhost:27017';
const dbName = 'VGPortal';
const client = new MongoClient(url);

let db;

// Middleware
app.use(bodyParser.urlencoded({ extended: true }));
app.use(express.json());
app.use(session({
    secret: 'secret-key',
    resave: false,
    saveUninitialized: false,
    store: MongoStore.create({
        mongoUrl: url,
        dbName: dbName,
        collectionName: 'sessions',
        ttl: 24 * 60 * 60, // 1 día
        autoRemove: 'native',
        crypto: {
            secret: 'secret-key'
        }
    }),
    cookie: {
        secure: false, // true solo en https
        sameSite: 'lax',
        maxAge: 24 * 60 * 60 * 1000 // 1 día
    }
}));

app.set('view engine', 'ejs');
app.use(express.static('public'));

// Rutas
// Dashboard temporal en construcción
app.use('/dashboard', require('./routes/dashboard'));
// Importante: la ruta /projects/new debe ir antes que /projects/:id

// Crear proyecto
app.get('/projects/new', (req, res) => {
    if (!req.session.user) return res.redirect('/');
    (async () => {
        let userWithRole = { ...req.session.user };
        const roles = await db.collection('roles').find({ estado: 'Activo', deleted_at: { $exists: false } }).toArray();
        let rol = roles.find(r => r._id && userWithRole.role && r._id.toString() === userWithRole.role.toString());
        if (rol) {
            userWithRole.rol_obj = rol;
            userWithRole.role_nombre = rol.nombre;
        } else {
            userWithRole.rol_obj = null;
            userWithRole.role_nombre = '';
        }
        res.render('project_new', { user: userWithRole });
    })();
});

app.post('/projects/new', async (req, res) => {
    if (!req.session.user) return res.redirect('/');
    const data = req.body;
    const valor_total = parseFloat(data.valor_total || 0);
    const margen_objetivo = parseFloat(data.margen_objetivo || 0);
    // Calcular valor ganado y margen automático
    let valor_ganado = 0;
    if (valor_total && margen_objetivo) {
        valor_ganado = valor_total * (margen_objetivo / 100);
    }
    await db.collection('projects').insertOne({
        ...data,
        valor_total,
        margen_objetivo,
        valor_ganado
    });
    res.redirect('/projects');
});

// Editar proyecto (GET)
app.get('/projects/edit/:id', async (req, res) => {
    if (!req.session.user) return res.redirect('/');
    const id = req.params.id;
    let project;
    try {
        project = await db.collection('projects').findOne({ _id: new ObjectId(id) });
    } catch (e) {
        project = await db.collection('projects').findOne({ _id: id });
    }
    if (!project) return res.status(404).send('Proyecto no encontrado');
    let userWithRole = { ...req.session.user };
    const roles = await db.collection('roles').find({ estado: 'Activo', deleted_at: { $exists: false } }).toArray();
    let rol = roles.find(r => r._id && userWithRole.role && r._id.toString() === userWithRole.role.toString());
    if (rol) {
        userWithRole.rol_obj = rol;
        userWithRole.role_nombre = rol.nombre;
    } else {
        userWithRole.rol_obj = null;
        userWithRole.role_nombre = '';
    }
    res.render('project_edit', { project, user: userWithRole });
});

// Editar proyecto (POST)
app.post('/projects/edit/:id', async (req, res) => {
    if (!req.session.user) return res.redirect('/');
    const id = req.params.id;
    const data = req.body;
    const valor_total = parseFloat(data.valor_total || 0);
    const margen_objetivo = parseFloat(data.margen_objetivo || 0);
    // Calcular valor ganado y margen automático
    let valor_ganado = 0;
    if (valor_total && margen_objetivo) {
        valor_ganado = valor_total * (margen_objetivo / 100);
    }
    await db.collection('projects').updateOne(
        { _id: new ObjectId(id) },
        { $set: { ...data, valor_total, margen_objetivo, valor_ganado } }
    );
    res.redirect('/projects');
});

// Eliminar proyecto
app.post('/projects/delete/:id', async (req, res) => {
    if (!req.session.user) return res.redirect('/');
    const id = req.params.id;
    await db.collection('projects').deleteOne({ _id: new ObjectId(id) });
    res.redirect('/projects');
});

app.get('/projects/:id', async (req, res) => {
    if (!req.session.user) return res.redirect('/');
    const id = req.params.id;
    let project;
    try {
        project = await db.collection('projects').findOne({ _id: new ObjectId(id) });
    } catch (e) {
        project = await db.collection('projects').findOne({ _id: id });
    }
    if (!project) return res.status(404).send('Proyecto no encontrado');
    const milestones = await db.collection('milestones').find({ project_id: id }).toArray();
    const timesheets = await db.collection('timesheets').find({ project_id: id }).toArray();
    const expenses = await db.collection('expenses').find({ project_id: id }).toArray();
    const revenues = await db.collection('revenues').find({ project_id: id }).toArray();
    const kpi = require('./routes/projects/index').calculateEVM(project, milestones, timesheets, expenses, revenues);
    let userWithRole = { ...req.session.user };
    const roles = await db.collection('roles').find({ estado: 'Activo', deleted_at: { $exists: false } }).toArray();
    let rol = roles.find(r => r._id && userWithRole.role && r._id.toString() === userWithRole.role.toString());
    if (rol) {
        userWithRole.rol_obj = rol;
        userWithRole.role_nombre = rol.nombre;
    } else {
        userWithRole.rol_obj = null;
        userWithRole.role_nombre = '';
    }
    res.render('projects_detail', { project: { ...project, kpi }, milestones, timesheets, expenses, revenues, user: userWithRole });
});
app.get('/projects/new', (req, res) => {
    if (!req.session.user) return res.redirect('/');
    res.render('project_new');
});

app.post('/projects/new', async (req, res) => {
    if (!req.session.user) return res.redirect('/');
    const data = req.body;
    // Guardar proyecto
    await db.collection('projects').insertOne({
        ...data,
        budget_total: parseFloat(data.budget_total || 0),
        margen_objetivo: parseFloat(data.margen_objetivo || 0)
    });
    res.redirect('/projects');
});
app.get('/projects', async (req, res) => {
    if (!req.session.user) return res.redirect('/');
    const filtro = req.query.filtro ? req.query.filtro.trim() : '';
    let query = {};
    if (filtro) {
        query = {
            $or: [
                { nombre: { $regex: filtro, $options: 'i' } },
                { codigo: { $regex: filtro, $options: 'i' } }
            ]
        };
    }
    const projects = await db.collection('projects').find(query).toArray();
    // KPIs
    const results = [];
    for (const project of projects) {
        const milestones = await db.collection('milestones').find({ project_id: project._id.toString() }).toArray();
        const timesheets = await db.collection('timesheets').find({ project_id: project._id.toString() }).toArray();
        const expenses = await db.collection('expenses').find({ project_id: project._id.toString() }).toArray();
        const revenues = await db.collection('revenues').find({ project_id: project._id.toString() }).toArray();
        // Para KPIs, usar valor_total como BAC
        const kpi = require('./routes/projects/index').calculateEVM({ ...project, budget_total: project.valor_total }, milestones, timesheets, expenses, revenues);
        results.push({ ...project, kpi });
    }
    let userWithRole = { ...req.session.user };
    const roles = await db.collection('roles').find({ estado: 'Activo', deleted_at: { $exists: false } }).toArray();
    let rol = roles.find(r => r._id && userWithRole.role && r._id.toString() === userWithRole.role.toString());
    if (rol) {
        userWithRole.rol_obj = rol;
        userWithRole.role_nombre = rol.nombre;
    } else {
        userWithRole.rol_obj = null;
        userWithRole.role_nombre = '';
    }
    res.render('projects', { projects: results, filtro, user: userWithRole });
});
app.get('/welcome', async (req, res) => {
    let userWithRole = { ...req.session.user };
    if (userWithRole && userWithRole.role) {
        const rol = await db.collection('roles').findOne({ _id: new ObjectId(userWithRole.role) });
        if (rol) {
            userWithRole.rol_obj = rol;
            userWithRole.role_nombre = rol.nombre;
        }
    }
    res.render('welcome', { user: userWithRole });
});
app.get('/', (req, res) => {
    res.render('login', { error: null });
});

app.post('/login', async (req, res) => {
    const { username, password } = req.body;
    try {
        const user = await db.collection('users').findOne({ username, password });
        if (user) {
            let userWithRole = { ...user };
            let rol = null;
            // Si el campo user.role es un ObjectId, buscar por _id
            if (ObjectId.isValid(user.role)) {
                rol = await db.collection('roles').findOne({ _id: new ObjectId(user.role) });
            } else {
                // Si es string, buscar por nombre
                rol = await db.collection('roles').findOne({ nombre: user.role });
            }
            if (rol) {
                userWithRole.rol_obj = rol;
                userWithRole.role_nombre = rol.nombre;
            } else {
                userWithRole.rol_obj = null;
                userWithRole.role_nombre = '';
            }
            req.session.user = userWithRole;
            console.log('Login - usuario guardado en sesión:', req.session.user);
            if (userWithRole.role_nombre === 'Estandar') {
                res.redirect('/timesheet');
            } else {
                res.redirect('/welcome');
            }
        } else {
            res.render('login', { error: 'Usuario o contraseña incorrectos' });
        }
    } catch (err) {
        console.error('Error en el login', err);
        res.status(500).render('login', { error: 'Error en el servidor' });
    }
});

app.get('/portal', async (req, res) => {
    if (req.session.user) {
        try {
            const users = await db.collection('users').find().toArray();
            let userWithRole = { ...req.session.user };
            if (userWithRole && userWithRole.role) {
                const rol = await db.collection('roles').findOne({ _id: new ObjectId(userWithRole.role) });
                if (rol) {
                    userWithRole.rol_obj = rol;
                    userWithRole.role_nombre = rol.nombre;
                }
            }
            res.render('portal', { user: userWithRole, users: users });
        } catch (err) {
            console.error('Error fetching users', err);
            res.status(500).render('portal', { user: req.session.user, users: [], error: 'Error al cargar usuarios' });
        }
    } else {
        res.redirect('/');
    }
});

app.get('/logout', (req, res) => {
    req.session.destroy((err) => {
        if (err) {
            // Redirigir a portal si hay error para evitar bucles
            return res.redirect('/portal');
        }
        res.redirect('/');
    });
});

async function startServer() {
    try {
        await client.connect();
        console.log('Conectado a MongoDB');
        db = client.db(dbName);


        // Crear usuarios iniciales con roles
        const initialUsers = [
            { username: 'admin', password: 'admin123', role: 'Administrador' },
            { username: 'gerente', password: 'admin123', role: 'Gerente de proyectos' },
            { username: 'estandar', password: 'admin123', role: 'Estandar' },
            { username: 'director', password: 'admin123', role: 'Director' }
        ];
        for (const user of initialUsers) {
            const exists = await db.collection('users').findOne({ username: user.username });
            if (!exists) {
                await db.collection('users').insertOne(user);
            }
        }

    // Hacer db accesible en app.locals para rutas anidadas
    app.locals.db = db;

    const usersRouter = require('./routes/users')(db);
    app.use('/users', usersRouter);



    // Módulo de gestión de proyectos
    const projectRoutes = require('./routes/projects/index')(db);
    app.use('/projects', projectRoutes);

    // Módulo de timesheet
    const timesheetRoutes = require('./routes/timesheet');
    app.use('/timesheet', timesheetRoutes);

    // Módulo de asignaciones de usuarios a proyectos
    const asignacionesRoutes = require('./routes/asignaciones');
    app.use('/asignaciones', asignacionesRoutes);



        // Módulo de administración de roles y tarifas (legacy)
        const rolesRoutes = require('./routes/roles');
        app.use('/roles', rolesRoutes);

    // ...eliminar endpoint duplicado, se mantiene solo en routes/roles.js...

    // Nuevo módulo de Roles
    const rolesNuevoRoutes = require('./routes/roles_nuevo');
    app.use('/roles_nuevo', rolesNuevoRoutes);

        app.listen(port, () => {
            console.log(`Servidor corriendo en http://localhost:${port}`);
        });
    } catch (err) {
        console.error('Error al iniciar el servidor', err);
        process.exit(1);
    }
}

startServer();
