const { MongoClient, ObjectId } = require('mongodb');

async function migrarRolesUsuarios() {
  const client = await MongoClient.connect('mongodb://localhost:27017');
  const db = client.db('VGPortal');
  const roles = await db.collection('roles').find({}).toArray();
  const users = await db.collection('users').find({}).toArray();
  let actualizados = 0;
  for (const user of users) {
    if (user.role && typeof user.role === 'string') {
      const rol = roles.find(r => r.nombre === user.role);
      if (rol) {
        await db.collection('users').updateOne({ _id: user._id }, { $set: { role: rol._id } });
        actualizados++;
        console.log(`Usuario ${user.username} migrado a role ObjectId: ${rol._id}`);
      }
    }
  }
  client.close();
  console.log(`Usuarios migrados: ${actualizados}`);
}

migrarRolesUsuarios().catch(console.error);
