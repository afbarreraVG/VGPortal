const { MongoClient } = require('mongodb');

async function verificarRolesActivos() {
  const client = await MongoClient.connect('mongodb://localhost:27017');
  const db = client.db('VGPortal');
  const roles = await db.collection('roles').find({ deleted_at: { $exists: false } }).toArray();
  let activos = 0;
  let inactivos = 0;
  for (const rol of roles) {
    if (rol.estado === 'Activo') activos++;
    else inactivos++;
  }
  console.log('Total roles:', roles.length);
  console.log('Activos:', activos);
  console.log('Inactivos:', inactivos);
  if (inactivos > 0) {
    for (const rol of roles) {
      if (rol.estado !== 'Activo') {
        await db.collection('roles').updateOne({ _id: rol._id }, { $set: { estado: 'Activo' } });
        console.log('Activado:', rol.nombre);
      }
    }
    console.log('Todos los roles han sido activados.');
  } else {
    console.log('Todos los roles ya están activos.');
  }
  client.close();
}

verificarRolesActivos().catch(console.error);
