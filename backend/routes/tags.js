const express = require('express');
const Tag = require('../models/Tag');
const Post = require('../models/Post');
const authMiddleware = require('../middleware/auth');

const router = express.Router();

router.get('/', async (req, res) => {
    try {
        const tags = await Tag.find().sort({ name: 1 });
        res.json(tags);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

router.post('/', authMiddleware, async (req, res) => {
    try {
        const { name } = req.body;
        const slug = name.toLowerCase().replace(/\s/g, '-');
        
        const existingTag = await Tag.findOne({ slug });
        if (existingTag) {
            return res.status(400).json({ error: 'Tag already exists' });
        }
        
        const tag = await Tag.create({ name, slug });
        res.status(201).json(tag);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

router.post('/post/:postId/tag/:tagId', authMiddleware, async (req, res) => {
    try {
        const { postId, tagId } = req.params;
        
        const post = await Post.findById(postId);
        if (!post) {
            return res.status(404).json({ error: 'Post not found' });
        }
        
        if (post.author.toString() !== req.userId) {
            return res.status(403).json({ error: 'You can only tag your own posts' });
        }
        
        const tag = await Tag.findById(tagId);
        if (!tag) {
            return res.status(404).json({ error: 'Tag not found' });
        }
        
        if (!post.tags.includes(tag.name)) {
            post.tags.push(tag.name);
            await post.save();
        }
        
        if (!tag.posts.includes(postId)) {
            tag.posts.push(postId);
            await tag.save();
        }
        
        res.json({ message: 'Tag added to post', post, tag });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

router.get('/:tagSlug/posts', async (req, res) => {
    try {
        const { tagSlug } = req.params;
        const tag = await Tag.findOne({ slug: tagSlug });
        
        if (!tag) {
            return res.status(404).json({ error: 'Tag not found' });
        }
        
        const posts = await Post.find({ tags: tag.name })
            .populate('author', 'username avatar')
            .sort({ createdAt: -1 });
        
        res.json({ tag, posts });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

module.exports = router;