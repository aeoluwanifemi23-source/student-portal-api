process.env.JWT_SECRET = 'test-only-secret';

const { test, before, beforeEach, after } = require('node:test');
const assert = require('node:assert/strict');
const mongoose = require('mongoose');
const request = require('supertest');
const app = require('../app');
const Student = require('../models/Student');

// Uses TEST_MONGO_URI if set, otherwise a throwaway in-memory MongoDB.
let memoryServer;

before(async () => {
  let uri = process.env.TEST_MONGO_URI;
  if (!uri) {
    const { MongoMemoryServer } = require('mongodb-memory-server');
    memoryServer = await MongoMemoryServer.create();
    uri = memoryServer.getUri();
  }
  await mongoose.connect(uri, { dbName: 'student-portal-tests' });
  await Student.init(); // wait for the unique indexes
});

beforeEach(() => Student.deleteMany({}));

after(async () => {
  await mongoose.disconnect();
  if (memoryServer) await memoryServer.stop();
});

const ada = {
  name: 'Ada Obi',
  regNumber: '240405001',
  email: 'ada@example.com',
  password: 'correct-horse',
};
const bola = { ...ada, name: 'Bola Ade', regNumber: '240405002', email: 'bola@example.com' };

const register = async (student) => {
  const res = await request(app).post('/api/students').send(student);
  assert.equal(res.status, 201);
  return { id: res.body.data._id, auth: `Bearer ${res.body.token}`, body: res.body };
};

test('registers a student without exposing the password', async () => {
  const { body } = await register(ada);
  assert.equal(body.data.email, ada.email);
  assert.ok(!JSON.stringify(body).includes('passwordHash'));
  const saved = await Student.findOne().select('+passwordHash');
  assert.notEqual(saved.passwordHash, ada.password);
});

test('rejects bad registrations', async () => {
  const bad = [
    undefined,
    { ...ada, name: '' },
    { ...ada, email: 'not-an-email' },
    { ...ada, password: 'short' },
    { ...ada, password: 'x'.repeat(73) },
  ];
  for (const body of bad) {
    assert.equal((await request(app).post('/api/students').send(body)).status, 400);
  }
  const broken = await request(app).post('/api/students').type('json').send('{oops');
  assert.equal(broken.status, 400);
});

test('rejects a repeated email or registration number', async () => {
  await register(ada);
  for (const clash of [
    { ...bola, email: 'ADA@example.com' },
    { ...bola, regNumber: ada.regNumber },
  ]) {
    assert.equal((await request(app).post('/api/students').send(clash)).status, 409);
  }
});

test('logs in with the right password only', async () => {
  await register(ada);
  const login = (body) => request(app).post('/api/students/login').send(body);

  const ok = await login({ email: 'Ada@Example.com', password: ada.password });
  assert.equal(ok.status, 200);
  assert.ok(ok.body.token);
  assert.ok(!JSON.stringify(ok.body).includes('passwordHash'));

  assert.equal((await login({ email: ada.email, password: 'wrong-password' })).status, 401);
  assert.equal((await login({ email: 'no@example.com', password: 'whatever1' })).status, 401);
  assert.equal((await login({ email: { $ne: null }, password: ada.password })).status, 400);
});

test('students can only reach their own record', async () => {
  const a = await register(ada);
  const b = await register(bola);
  const url = `/api/students/${b.id}`;

  assert.equal((await request(app).get(url)).status, 401);
  assert.equal((await request(app).get(url).set('Authorization', 'Bearer junk')).status, 401);
  for (const method of ['get', 'put', 'delete']) {
    const res = await request(app)[method](url).set('Authorization', a.auth).send({ name: 'X' });
    assert.equal(res.status, 403);
  }
  assert.equal((await request(app).get(url).set('Authorization', b.auth)).body.data.name, bola.name);
});

test('updates name and regNumber but never email', async () => {
  const a = await register(ada);
  const put = (body) =>
    request(app).put(`/api/students/${a.id}`).set('Authorization', a.auth).send(body);

  const ok = await put({ name: 'Ada N. Obi', regNumber: '240405009' });
  assert.equal(ok.status, 200);
  assert.equal(ok.body.data.name, 'Ada N. Obi');
  assert.equal((await put({ email: 'new@example.com' })).status, 403);
  assert.equal((await put({})).status, 400);
  assert.equal((await put({ name: '' })).status, 400);

  await register(bola);
  assert.equal((await put({ regNumber: bola.regNumber })).status, 409);
});

test('deletes the account', async () => {
  const a = await register(ada);
  const url = `/api/students/${a.id}`;
  assert.equal((await request(app).delete(url).set('Authorization', a.auth)).status, 200);
  assert.equal((await request(app).get(url).set('Authorization', a.auth)).status, 404);
});

test('unknown routes return 404', async () => {
  assert.equal((await request(app).get('/nope')).status, 404);
});
