const request = require('supertest');
const app = require('../../src/app');

describe('POST /v1/fragments integration', () => {
  // Update these to match the working credentials from your other tests
  /* const email = 'test-user1@fragments-testing.com';
  const password = 'test-password1';*/

  const email = 'user1@email.com';
  const password = 'password1';
  const authHeader = `Basic ${Buffer.from(`${email}:${password}`).toString('base64')}`;

  test('POST /v1/fragments with plain text should succeed', async () => {
    const res = await request(app)
      .post('/v1/fragments')
      .set('Authorization', authHeader)
      .set('Content-Type', 'text/plain')
      .send('This is my fragment');

    expect(res.statusCode).toBe(201);
    expect(res.body.status).toBe('ok'); // Usually fragments return a status: 'ok'
    expect(res.body.fragment.type).toBe('text/plain');
    expect(res.headers.location).toBeDefined();
    
    expect(res.body.fragment.ownerId).not.toBe(email);
    expect(res.body.fragment.ownerId).toHaveLength(64); // SHA256 hex length
  });

  test('POST /v1/fragments with unsupported type should return 415', async () => {
    const res = await request(app)
      .post('/v1/fragments')
      .set('Authorization', authHeader)
      .set('Content-Type', 'image/gif') 
      .send('fake-binary-data');

    expect(res.statusCode).toBe(415);
  });
});
