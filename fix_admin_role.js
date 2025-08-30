// script para asegurar que el rol Administrador existe y el usuario admin lo tiene asignado correctamente
const { MongoClient, ObjectId } = require('mongodb');

const url = 'mongodb://localhost:27017';
const dbName = 'VGPortal';

async function fixAdminRole() {
    const client = new MongoClient(url);
    await client.connect();
    const db = client.db(dbName);

    // Buscar o crear el rol Administrador
    let rol = await db.collection('roles').findOne({ nombre: 'Administrador' });
    if (!rol) {
        const result = await db.collection('roles').insertOne({ nombre: 'Administrador', estado: 'Activo' });
        rol = await db.collection('roles').findOne({ _id: result.insertedId });
        console.log('Rol Administrador creado:', rol);
    } else {
        console.log('Rol Administrador ya existe:', rol);
    }

    // Asignar el ObjectId del rol al usuario admin
    await db.collection('users').updateOne(
        { username: 'admin' },
        { $set: { role: rol._id } }
    );
    console.log('Usuario admin actualizado con el rol Administrador:', rol._id);

    await client.close();
    console.log('Script finalizado.');
}

fixAdminRole();
