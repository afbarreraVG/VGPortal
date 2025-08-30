const { MongoClient } = require('mongodb');

async function activarTodosLosRoles() {
  const client = await MongoClient.connect('mongodb://localhost:27017');
  const db = client.db('VGPortal');
  const roles = await db.collection('roles').find({ deleted_at: { $exists: false } }).toArray();
  let actualizados = 0;
  for (const rol of roles) {
    if (rol.estado !== 'Activo') {
      await db.collection('roles').updateOne({ _id: rol._id }, { $set: { estado: 'Activo' } });
      actualizados++;
    }
  }
  console.log(`Roles activados: ${actualizados}`);
  client.close();
}

activarTodosLosRoles().catch(console.error);
