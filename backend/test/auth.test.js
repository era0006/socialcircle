const request = require('supertest');
const app = require('../server');
const User = require('../models/User');

describe('Auth API', () => {
    beforeEach(async () => {
        await User.deleteMany({});
    });

    test('1. Register creates new user', async () => {
        const res = await request(app)
            .post('/api/auth/register')
            .send({ username: 'testuser', email: 'test@test.com', password: '123456' });
        expect(res.status).toBe(201);
        expect(res.body.token).toBeDefined();
        expect(res.body.user.username).toBe('testuser');
    });

    test('2. Login returns token', async () => {
        await request(app)
            .post('/api/auth/register')
            .send({ username: 'testuser', email: 'test@test.com', password: '123456' });
        
        const res = await request(app)
            .post('/api/auth/login')
            .send({ email: 'test@test.com', password: '123456' });
        expect(res.status).toBe(200);
        expect(res.body.token).toBeDefined();
    });

    test('3. Login fails with wrong password', async () => {
        await request(app)
            .post('/api/auth/register')
            .send({ username: 'testuser', email: 'test@test.com', password: '123456' });
        
        const res = await request(app)
            .post('/api/auth/login')
            .send({ email: 'test@test.com', password: 'wrong' });
        expect(res.status).toBe(401);
    });
});