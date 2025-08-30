// Script para limpiar y regenerar el usuario admin y el rol Administrador
const { MongoClient, ObjectId } = require('mongodb');

const url = 'mongodb://localhost:27017';
const dbName = 'VGPortal';

async function cleanAndFixAdmin() {
    const client = new MongoClient(url);
    await client.connect();
    const db = client.db(dbName);

    // Eliminar usuario admin y rol Administrador existentes
    await db.collection('users').deleteMany({ username: 'admin' });
    await db.collection('roles').deleteMany({ nombre: 'Administrador' });
    console.log('Usuario admin y rol Administrador eliminados.');

    // Crear rol Administrador
    const result = await db.collection('roles').insertOne({ nombre: 'Administrador', estado: 'Activo' });
    const rol = await db.collection('roles').findOne({ _id: result.insertedId });
    console.log('Rol Administrador creado:', rol);

    // Crear usuario admin con el ObjectId del rol
    await db.collection('users').insertOne({ username: 'admin', password: 'admin123', role: rol._id });
    console.log('Usuario admin creado con el rol Administrador:', rol._id);

    await client.close();
    console.log('Script finalizado.');
}

cleanAndFixAdmin();
