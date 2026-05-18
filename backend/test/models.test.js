const mongoose = require('mongoose');
const User = require('../models/User');
const Post = require('../models/Post');

describe('Models', () => {
    test('7. User model has required fields', () => {
        const user = new User({ username: 'test', email: 'test@test.com', password: '123456' });
        expect(user.username).toBe('test');
        expect(user.email).toBe('test@test.com');
    });

    test('8. User validation fails without username', () => {
        const user = new User({ email: 'test@test.com', password: '123456' });
        const error = user.validateSync();
        expect(error.errors.username).toBeDefined();
    });

    test('9. Post model has required fields', () => {
        const post = new Post({ title: 'Title', content: 'Content', author: new mongoose.Types.ObjectId() });
        expect(post.title).toBe('Title');
        expect(post.content).toBe('Content');
    });

    test('10. Post validation fails without title', () => {
        const post = new Post({ content: 'Content', author: new mongoose.Types.ObjectId() });
        const error = post.validateSync();
        expect(error.errors.title).toBeDefined();
    });
});