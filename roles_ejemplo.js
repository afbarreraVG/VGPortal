const { MongoClient } = require('mongodb');

async function poblarRolesEjemplo() {
  const client = await MongoClient.connect('mongodb://localhost:27017');
  const db = client.db('VGPortal');
  const rolesEjemplo = [
    { nombre: 'Administrador', estado: 'Activo', descripcion: 'Acceso total', centro_costo: 'General', created_at: new Date(), updated_at: new Date() },
    { nombre: 'Gerente de proyectos', estado: 'Activo', descripcion: 'Gestión de proyectos', centro_costo: 'Proyectos', created_at: new Date(), updated_at: new Date() },
    { nombre: 'Estandar', estado: 'Activo', descripcion: 'Usuario estándar', centro_costo: 'Operaciones', created_at: new Date(), updated_at: new Date() },
    { nombre: 'Director', estado: 'Activo', descripcion: 'Dirección general', centro_costo: 'Dirección', created_at: new Date(), updated_at: new Date() }
  ];
  for (const rol of rolesEjemplo) {
    await db.collection('roles').insertOne(rol);
    console.log('Rol creado:', rol.nombre);
  }
  client.close();
  console.log('Roles de ejemplo creados.');
}

poblarRolesEjemplo().catch(console.error);
