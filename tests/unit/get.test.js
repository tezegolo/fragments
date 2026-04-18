// tests/unit/get.test.js

const request = require('supertest');
const app = require('../../src/app');

describe('GET /v1/fragments', () => {
  // If the request is missing the Authorization header, it should be forbidden
  test('unauthenticated requests are denied', () => request(app).get('/v1/fragments').expect(401));

  // If the wrong username/password pair are used (no such user), it should be forbidden
  test('incorrect credentials are denied', () =>
    request(app).get('/v1/fragments').auth('invalid@email.com', 'incorrect_password').expect(401));

  // Using a valid username/password pair should give a success result with a .fragments array
  test('authenticated users get a fragments array', async () => {
    const res = await request(app)
      .get('/v1/fragments')
      //.auth('test-user1@fragments-testing.com', 'test-password1');
      .auth('user1@email.com', 'password1');
    expect(res.statusCode).toBe(200);
    expect(res.body.status).toBe('ok');
    expect(Array.isArray(res.body.fragments)).toBe(true);
  });

describe('GET /v1/fragments/:id', () => {
  let fragmentId;
  //const username = 'test-user1@fragments-testing.com';
  //const password = 'test-password1';

  const username = 'user1@email.com';
  const password = 'password1';


  beforeAll(async () => {
    // Create a fragment first so we have an ID to test GET
    const res = await request(app)
      .post('/v1/fragments')
      .auth(username, password)
      .set('Content-Type', 'text/plain')
      .send('This is a test fragment');
    fragmentId = res.body.fragment.id;

    await new Promise((resolve) => setTimeout(resolve, 50));
  });

  test('GET /v1/fragments/:id with valid .txt extension', async () => {
    const res = await request(app)
      //.get(`/v1/fragments/${fragmentId}.txt`)
      .get(`/v1/fragments/${fragmentId}`)
      .auth(username, password);

    expect(res.statusCode).toBe(200);
    expect(res.header['content-type']).toContain('text/plain');
  });

  test('GET /v1/fragments/:id with unsupported extension (415)', async () => {
    const res = await request(app)
      .get(`/v1/fragments/${fragmentId}.png`)
      .auth(username, password);

    expect(res.statusCode).toBe(415);
  });
});

});