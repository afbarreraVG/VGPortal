const { MongoClient } = require('mongodb');

async function verificarYCrearRol() {
  const client = await MongoClient.connect('mongodb://localhost:27017');
  const db = client.db('VGPortal');
  const roles = await db.collection('roles').find({ estado: 'Activo', deleted_at: { $exists: false } }).toArray();
  if (roles.length === 0) {
    const nuevoRol = { nombre: 'Administrador', estado: 'Activo', deleted_at: null };
    await db.collection('roles').insertOne(nuevoRol);
    console.log('Rol de prueba creado:', nuevoRol);
  } else {
    console.log('Roles activos encontrados:', roles);
  }
  client.close();
}

verificarYCrearRol().catch(console.error);
