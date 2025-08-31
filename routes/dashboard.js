const express = require('express');
const router = express.Router();

router.get('/', (req, res) => {
    (async () => {
        let userWithRole = req.session.user ? { ...req.session.user } : null;
        if (userWithRole && userWithRole.role) {
            const { ObjectId } = require('mongodb');
            const rol = await req.app.locals.db.collection('roles').findOne({ _id: new ObjectId(userWithRole.role) });
            if (rol) {
                userWithRole.rol_obj = rol;
                userWithRole.role_nombre = rol.nombre;
            }
        }
        res.render('dashboard', { user: userWithRole });
    })();
});

module.exports = router;
