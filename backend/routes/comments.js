const express = require('express');
const Comment = require('../models/Comment');
const Post = require('../models/Post');
const authMiddleware = require('../middleware/auth');
const { broadcastToAll, notifyUser } = require('../ws/handler');

const router = express.Router();

router.get('/post/:postId', async (req, res) => {
    try {
        const comments = await Comment.find({ post: req.params.postId })
            .populate('author', 'username avatar')
            .sort({ createdAt: -1 });
        res.json(comments);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

router.post('/', authMiddleware, async (req, res) => {
    try {
        const { content, postId } = req.body;
        const post = await Post.findById(postId);
        if (!post) return res.status(404).json({ error: 'Post not found' });
        
        const comment = await Comment.create({ 
            content, 
            author: req.userId, 
            post: postId 
        });
        await comment.populate('author', 'username avatar');
        
        const commentCount = await Comment.countDocuments({ post: postId });
        
        broadcastToAll('new_comment', { 
            comment: {
                _id: comment._id,
                content: comment.content,
                createdAt: comment.createdAt,
                author: comment.author,
                post: comment.post
            },
            postId, 
            commentCount 
        });
        
        if (post.author.toString() !== req.userId) {
            notifyUser(post.author.toString(), {
                title: '💬 New Comment',
                message: `${comment.author.username} commented on your post`
            });
        }
        
        res.status(201).json(comment);
    } catch (err) {
        console.error('Comment error:', err);
        res.status(500).json({ error: err.message });
    }
});

router.put('/:id', authMiddleware, async (req, res) => {
    try {
        const comment = await Comment.findById(req.params.id);
        if (!comment) return res.status(404).json({ error: 'Comment not found' });
        if (comment.author.toString() !== req.userId) {
            return res.status(403).json({ error: 'You can only edit your own comments' });
        }
        comment.content = req.body.content;
        await comment.save();
        await comment.populate('author', 'username avatar');
        
        res.json(comment);
    } catch (err) {
        console.error('Update comment error:', err);
        res.status(500).json({ error: err.message });
    }
});

router.delete('/:id', authMiddleware, async (req, res) => {
    try {
        const comment = await Comment.findById(req.params.id);
        if (!comment) return res.status(404).json({ error: 'Comment not found' });
        if (comment.author.toString() !== req.userId) {
            return res.status(403).json({ error: 'You can only delete your own comments' });
        }
        await Comment.deleteOne({ _id: req.params.id });
        
        const commentCount = await Comment.countDocuments({ post: comment.post });
        
        broadcastToAll('comment_count_update', { 
            postId: comment.post.toString(), 
            commentCount 
        });
        
        res.json({ message: 'Comment deleted successfully' });
    } catch (err) {
        console.error('Delete comment error:', err);
        res.status(500).json({ error: err.message });
    }
});

module.exports = router;