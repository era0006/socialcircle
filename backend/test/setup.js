const mongoose = require('mongoose');
require('dotenv').config();

beforeAll(async () => {
    const url = process.env.MONGODB_URI || 'mongodb://localhost:27017/testdb';
    await mongoose.connect(url);
});

afterAll(async () => {
    await mongoose.connection.close();
});