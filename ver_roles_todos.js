const { MongoClient } = require('mongodb');

async function mostrarTodosLosRoles() {
  const client = await MongoClient.connect('mongodb://localhost:27017');
  const db = client.db('VGPortal');
  const roles = await db.collection('roles').find({}).toArray();
  console.log('Roles en la colección:');
  roles.forEach(rol => {
    console.log(`Nombre: ${rol.nombre}, Estado: ${rol.estado || 'Sin estado'}, Descripción: ${rol.descripcion || ''}`);
  });
  client.close();
}

mostrarTodosLosRoles().catch(console.error);
