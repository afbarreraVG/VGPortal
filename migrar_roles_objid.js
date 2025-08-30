// migrar_roles_objid.js
// Script para migrar el campo 'role' de los usuarios a ObjectId correcto

const { MongoClient, ObjectId } = require('mongodb');

const url = 'mongodb://localhost:27017';
const dbName = 'VGPortal';

async function migrateRoles() {
    const client = new MongoClient(url);
    await client.connect();
    const db = client.db(dbName);
    const roles = await db.collection('roles').find({}).toArray();
    const users = await db.collection('users').find({}).toArray();

    for (const user of users) {
        if (typeof user.role === 'string') {
            const rol = roles.find(r => r.nombre === user.role);
            if (rol) {
                await db.collection('users').updateOne(
                    { _id: user._id },
                    { $set: { role: rol._id } }
                );
                console.log(`Usuario ${user.username} migrado a role ObjectId: ${rol.nombre}`);
            }
        }
    }
    await client.close();
    console.log('Migración completada.');
}

migrateRoles();
