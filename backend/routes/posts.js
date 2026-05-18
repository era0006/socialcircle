const express = require('express');
const Post = require('../models/Post');
const authMiddleware = require('../middleware/auth');
const { broadcastToAll } = require('../ws/handler');

const router = express.Router();

router.get('/', async (req, res) => {
    try {
        const { page = 1, limit = 10, search = '' } = req.query;
        let filter = {};
        if (search && search.trim() !== '') {
            filter = {
                $or: [
                    { title: { $regex: search, $options: 'i' } },
                    { content: { $regex: search, $options: 'i' } },
                    { tags: { $in: [new RegExp(search, 'i')] } }
                ]
            };
        }
        const posts = await Post.find(filter)
            .populate('author', 'username avatar')
            .sort({ createdAt: -1 })
            .skip((parseInt(page) - 1) * parseInt(limit))
            .limit(parseInt(limit));
        
        const Comment = require('../models/Comment');
        const postsWithComments = await Promise.all(posts.map(async (post) => {
            const commentCount = await Comment.countDocuments({ post: post._id });
            return {
                ...post.toObject(),
                comments: commentCount
            };
        }));
        
        const total = await Post.countDocuments(filter);
        res.json({ posts: postsWithComments, total, page: parseInt(page), totalPages: Math.ceil(total / parseInt(limit)) });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

router.get('/:id', async (req, res) => {
    try {
        const post = await Post.findById(req.params.id).populate('author', 'username avatar bio');
        if (!post) return res.status(404).json({ error: 'Post not found' });
        const Comment = require('../models/Comment');
        const comments = await Comment.find({ post: req.params.id }).populate('author', 'username avatar');
        const commentCount = await Comment.countDocuments({ post: req.params.id });
        res.json({ ...post.toObject(), comments, commentsCount: commentCount });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

router.post('/', authMiddleware, async (req, res) => {
    try {
        const { title, content, image, tags } = req.body;
        const post = await Post.create({
            title, content, image: image || '', tags: tags || [], author: req.userId
        });
        await post.populate('author', 'username avatar');
        
        const postWithComments = {
            ...post.toObject(),
            comments: 0
        };
        
        broadcastToAll('new_post', postWithComments);
        res.status(201).json(post);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

router.put('/:id', authMiddleware, async (req, res) => {
    try {
        const post = await Post.findById(req.params.id);
        if (!post) return res.status(404).json({ error: 'Post not found' });
        if (post.author.toString() !== req.userId) {
            return res.status(403).json({ error: 'You can only edit your own posts' });
        }
        const { title, content, image, tags } = req.body;
        post.title = title || post.title;
        post.content = content || post.content;
        post.image = image || post.image;
        post.tags = tags || post.tags;
        await post.save();
        await post.populate('author', 'username avatar');
        
        const Comment = require('../models/Comment');
        const commentCount = await Comment.countDocuments({ post: post._id });
        const postWithComments = {
            ...post.toObject(),
            comments: commentCount
        };
        
        broadcastToAll('post_updated', postWithComments);
        res.json(post);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

router.delete('/:id', authMiddleware, async (req, res) => {
    try {
        const post = await Post.findById(req.params.id);
        if (!post) return res.status(404).json({ error: 'Post not found' });
        if (post.author.toString() !== req.userId) {
            return res.status(403).json({ error: 'You can only delete your own posts' });
        }
        await Post.deleteOne({ _id: req.params.id });
        const Comment = require('../models/Comment');
        await Comment.deleteMany({ post: req.params.id });
        broadcastToAll('post_deleted', { id: req.params.id });
        res.json({ message: 'Post deleted successfully' });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

router.post('/:id/like', authMiddleware, async (req, res) => {
    try {
        const post = await Post.findById(req.params.id);
        if (!post) return res.status(404).json({ error: 'Post not found' });
        
        const userId = req.userId;
        const hasLiked = post.likes.includes(userId);
        
        if (hasLiked) {
            post.likes = post.likes.filter(id => id.toString() !== userId);
        } else {
            post.likes.push(userId);
        }
        await post.save();
        
        const likesCount = post.likes.length;
        
        console.log(`🔴 Like update: post ${post._id}, likes: ${likesCount}, user: ${userId}, action: ${hasLiked ? 'unlike' : 'like'}`);
        
        broadcastToAll('like_update', { 
            postId: post._id.toString(), 
            likes: likesCount 
        });
        
        res.json({ likes: likesCount, liked: !hasLiked });
    } catch (err) {
        console.error('Like error:', err);
        res.status(500).json({ error: err.message });
    }
});

module.exports = router;