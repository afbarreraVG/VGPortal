const request = require('supertest');
const express = require('express');
const session = require('express-session');
const timesheetRoutes = require('./timesheet');

describe('Timesheet Integration', () => {
  let app;
  beforeAll(() => {
    app = express();
    app.use(express.urlencoded({ extended: true }));
    app.use(session({ secret: 'test', resave: false, saveUninitialized: true }));
    app.use('/timesheet', timesheetRoutes);
  });

  test('GET /timesheet redirects if not logged in', async () => {
    const res = await request(app).get('/timesheet');
    expect(res.statusCode).toBe(302);
    expect(res.headers.location).toBe('/');
  });

  test('POST /timesheet/enviar redirects to /timesheet for logged in user', async () => {
    const agent = request.agent(app);
    app.request.session = { user: { _id: 'testid', role: 'Estandar', username: 'testuser' } };
    const res = await agent.post('/timesheet/enviar');
    expect([302,200]).toContain(res.statusCode);
    expect(res.headers.location).toBe('/timesheet');
  });
});
