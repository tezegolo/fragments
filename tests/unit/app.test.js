//app.test.js
const request = require('supertest');
const app = require('../../src/app');

describe('app 404 handler', () => {
  test('returns 404 JSON response for unknown routes', async () => {
    const res = await request(app).get('/this-route-does-not-exist');

    expect(res.statusCode).toBe(404);
    expect(res.body).toEqual({
      status: 'error',
      error: {
        message: 'not found',
        code: 404,
      },
    });
  });
});
