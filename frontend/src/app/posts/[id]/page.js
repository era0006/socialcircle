'use client';

import { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { getPost, deletePost, likePost } from '../../../lib/api';
import { createComment, updateComment, deleteComment, getComments } from '../../../lib/api';
import { wsService } from '../../../lib/ws';

export default function PostPage() {
    const { id } = useParams();
    const router = useRouter();
    const [post, setPost] = useState(null);
    const [comments, setComments] = useState([]);
    const [commentContent, setCommentContent] = useState('');
    const [loading, setLoading] = useState(true);
    const [user, setUser] = useState(null);
    const [editingCommentId, setEditingCommentId] = useState(null);
    const [editCommentContent, setEditCommentContent] = useState('');

    const loadData = async () => {
        try {
            const [postRes, commentsRes] = await Promise.all([
                getPost(id),
                getComments(id)
            ]);
            setPost(postRes.data);
            setComments(commentsRes.data);
        } catch (err) {
            console.error('Failed to load data:', err);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        const token = localStorage.getItem('token');
        if (!token) {
            router.push('/login');
            return;
        }

        const userData = localStorage.getItem('user');
        if (userData) setUser(JSON.parse(userData));

        loadData();

        const handleNewComment = (data) => {
            console.log('New comment received:', data);
            if (data.postId === id && data.comment) {
                setComments(prev => {
                    const exists = prev.some(c => c._id === data.comment._id);
                    if (exists) return prev;
                    return [data.comment, ...prev];
                });
                setPost(prev => prev ? { ...prev, commentsCount: data.commentCount } : prev);
            }
        };

        const handleCommentCountUpdate = (data) => {
            if (data.postId === id) {
                setPost(prev => prev ? { ...prev, commentsCount: data.commentCount } : prev);
            }
        };

        const handleLikeUpdate = (data) => {
            if (data.postId === id) {
                setPost(prev => prev ? { ...prev, likes: data.likes } : prev);
            }
        };

        wsService.on('new_comment', handleNewComment);
        wsService.on('comment_count_update', handleCommentCountUpdate);
        wsService.on('like_update', handleLikeUpdate);

        return () => {
            wsService.off('new_comment', handleNewComment);
            wsService.off('comment_count_update', handleCommentCountUpdate);
            wsService.off('like_update', handleLikeUpdate);
        };
    }, [id]);

    const handleLike = async () => {
        try {
            const res = await likePost(id);
            setPost(prev => prev ? { ...prev, likes: res.data.likes } : prev);
        } catch (err) {
            console.error('Failed to like:', err);
        }
    };

    const handleComment = async (e) => {
        e.preventDefault();
        if (!commentContent.trim()) return;
        
        const tempId = `temp-${Date.now()}-${Math.random()}`;
        const tempComment = {
            _id: tempId,
            content: commentContent,
            createdAt: new Date().toISOString(),
            author: user || { username: 'You', _id: 'temp' },
            post: id
        };
        
        setComments(prev => [tempComment, ...prev]);
        setCommentContent('');
        setPost(prev => prev ? { ...prev, commentsCount: (prev.commentsCount || 0) + 1 } : prev);
        
        try {
            const res = await createComment({ content: commentContent, postId: id });
            setComments(prev => prev.map(c => c._id === tempId ? res.data : c));
        } catch (err) {
            setComments(prev => prev.filter(c => c._id !== tempId));
            setPost(prev => prev ? { ...prev, commentsCount: (prev.commentsCount || 0) - 1 } : prev);
            console.error('Failed to comment:', err);
            alert('Failed to post comment');
        }
    };

    const handleUpdateComment = async (commentId) => {
        if (!editCommentContent.trim()) return;
        
        try {
            const res = await updateComment(commentId, { content: editCommentContent });
            setComments(prev => prev.map(c => c._id === commentId ? res.data : c));
            setEditingCommentId(null);
            setEditCommentContent('');
        } catch (err) {
            console.error('Failed to update comment:', err);
            alert('Failed to update comment');
        }
    };

    const handleDeleteComment = async (commentId) => {
        if (!confirm('Delete this comment?')) return;
        
        const deletedComment = comments.find(c => c._id === commentId);
        setComments(prev => prev.filter(c => c._id !== commentId));
        setPost(prev => prev ? { ...prev, commentsCount: Math.max(0, (prev.commentsCount || 0) - 1) } : prev);
        
        try {
            await deleteComment(commentId);
        } catch (err) {
            if (deletedComment) {
                setComments(prev => [deletedComment, ...prev]);
                setPost(prev => prev ? { ...prev, commentsCount: (prev.commentsCount || 0) + 1 } : prev);
            }
            console.error('Failed to delete comment:', err);
            alert('Failed to delete comment');
        }
    };

    const handleDeletePost = async () => {
        if (confirm('Delete this post?')) {
            try {
                await deletePost(id);
                router.push('/');
            } catch (err) {
                console.error('Failed to delete post:', err);
            }
        }
    };

    if (loading) return <div className="container"><div className="card">Loading...</div></div>;
    if (!post) return <div className="container"><div className="card">Post not found</div></div>;

    const isAuthor = user && post.author && post.author._id === user.id;

    return (
        <div className="container">
            <div className="card">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
                    <div>
                        <strong>{post.author?.username}</strong>
                        <span style={{ marginLeft: '12px', color: '#718096', fontSize: '12px' }}>
                            {new Date(post.createdAt).toLocaleDateString()}
                        </span>
                    </div>
                    <div>
                        {isAuthor && (
                            <>
                                <button onClick={() => router.push(`/posts/${id}/edit`)} className="btn" style={{ background: '#ffc107', marginRight: '8px' }}>Edit</button>
                                <button onClick={handleDeletePost} className="btn btn-danger">Delete</button>
                            </>
                        )}
                        <button onClick={() => router.push('/')} className="btn" style={{ background: '#718096', marginLeft: '8px' }}>Back</button>
                    </div>
                </div>
                <h1>{post.title}</h1>
                <p style={{ marginTop: '16px', lineHeight: '1.6' }}>{post.content}</p>
                {post.image && <img src={post.image} alt="post" style={{ maxWidth: '100%', marginTop: '16px', borderRadius: '12px' }} />}
                <div style={{ marginTop: '16px' }}>
                    <button onClick={handleLike} style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: '16px' }}>
                        ❤️ {post.likes?.length || 0} likes
                    </button>
                </div>
                {post.tags?.length > 0 && (
                    <div style={{ marginTop: '16px', display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                        {post.tags.map(tag => <span key={tag} className="tag">#{tag}</span>)}
                    </div>
                )}
            </div>

            <div className="card">
                <h3>Comments ({post.commentsCount || comments.length})</h3>
                <form onSubmit={handleComment} style={{ marginBottom: '20px' }}>
                    <textarea
                        placeholder="Write a comment..."
                        value={commentContent}
                        onChange={(e) => setCommentContent(e.target.value)}
                        rows={3}
                        required
                    />
                    <button type="submit" className="btn btn-primary">Post Comment</button>
                </form>
                {comments.length === 0 && <p style={{ color: '#718096', textAlign: 'center' }}>No comments yet</p>}
                {comments.map((comment, index) => (
                    <div key={comment._id && comment._id.toString()} className="comment">
                        <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                            <strong>{comment.author?.username}</strong>
                            <span style={{ fontSize: '12px', color: '#718096' }}>{new Date(comment.createdAt).toLocaleDateString()}</span>
                        </div>
                        {editingCommentId === comment._id ? (
                            <div style={{ marginTop: '8px' }}>
                                <textarea
                                    value={editCommentContent}
                                    onChange={(e) => setEditCommentContent(e.target.value)}
                                    rows={2}
                                    style={{ marginBottom: '8px', width: '100%' }}
                                />
                                <div style={{ display: 'flex', gap: '8px' }}>
                                    <button onClick={() => handleUpdateComment(comment._id)} className="btn btn-primary" style={{ padding: '4px 12px', fontSize: '12px' }}>Save</button>
                                    <button onClick={() => setEditingCommentId(null)} className="btn" style={{ padding: '4px 12px', fontSize: '12px', background: '#e2e8f0' }}>Cancel</button>
                                </div>
                            </div>
                        ) : (
                            <>
                                <p style={{ marginTop: '8px' }}>{comment.content}</p>
                                {(user?.id === comment.author?._id || isAuthor) && (
                                    <div style={{ display: 'flex', gap: '12px', marginTop: '8px' }}>
                                        <button 
                                            onClick={() => {
                                                setEditingCommentId(comment._id);
                                                setEditCommentContent(comment.content);
                                            }} 
                                            style={{ background: 'none', border: 'none', color: '#ffc107', cursor: 'pointer', fontSize: '12px' }}
                                        >
                                            Edit
                                        </button>
                                        <button 
                                            onClick={() => handleDeleteComment(comment._id)} 
                                            style={{ background: 'none', border: 'none', color: '#e74c3c', cursor: 'pointer', fontSize: '12px' }}
                                        >
                                            Delete
                                        </button>
                                    </div>
                                )}
                            </>
                        )}
                    </div>
                ))}
            </div>
        </div>
    );
}