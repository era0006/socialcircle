const request = require('supertest');
const app = require('../server');
const User = require('../models/User');
const Post = require('../models/Post');

describe('Posts API', () => {
    let token;
    let userId;

    beforeEach(async () => {
        await User.deleteMany({});
        await Post.deleteMany({});
        
        const res = await request(app)
            .post('/api/auth/register')
            .send({ username: 'testuser', email: 'test@test.com', password: '123456' });
        token = res.body.token;
        userId = res.body.user.id;
    });

    test('4. Create post', async () => {
        const res = await request(app)
            .post('/api/posts')
            .set('Authorization', `Bearer ${token}`)
            .send({ title: 'Test Post', content: 'Test Content', tags: ['test'] });
        expect(res.status).toBe(201);
        expect(res.body.title).toBe('Test Post');
    });

    test('5. Get all posts', async () => {
        await request(app)
            .post('/api/posts')
            .set('Authorization', `Bearer ${token}`)
            .send({ title: 'Test Post', content: 'Test Content' });
        
        const res = await request(app).get('/api/posts');
        expect(res.status).toBe(200);
        expect(res.body.posts.length).toBe(1);
    });

    test('6. Delete post', async () => {
        const post = await request(app)
            .post('/api/posts')
            .set('Authorization', `Bearer ${token}`)
            .send({ title: 'Test Post', content: 'Test Content' });
        
        const res = await request(app)
            .delete(`/api/posts/${post.body._id}`)
            .set('Authorization', `Bearer ${token}`);
        expect(res.status).toBe(200);
    });
});