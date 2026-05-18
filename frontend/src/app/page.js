'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { getPosts, likePost } from '../lib/api';
import { wsService } from '../lib/ws';

export default function HomePage() {
    const router = useRouter();
    const [posts, setPosts] = useState([]);
    const [loading, setLoading] = useState(true);
    const [onlineCount, setOnlineCount] = useState(0);
    const [search, setSearch] = useState('');

    useEffect(() => {
        const token = localStorage.getItem('token');
        if (!token) {
            router.push('/login');
            return;
        }

        wsService.connect(token);
        
        wsService.on('online_count', (data) => setOnlineCount(data.count));
        
        wsService.on('new_post', (data) => {
            setPosts(prev => [data, ...prev]);
        });
        
        wsService.on('like_update', (data) => {
            setPosts(prev => prev.map(post =>
                post._id === data.postId ? { ...post, likes: data.likes } : post
            ));
        });
        
        wsService.on('new_comment', (data) => {
            setPosts(prev => prev.map(post =>
                post._id === data.postId ? { ...post, comments: data.commentCount } : post
            ));
        });
        
        wsService.on('comment_count_update', (data) => {
            setPosts(prev => prev.map(post =>
                post._id === data.postId ? { ...post, comments: data.commentCount } : post
            ));
        });
        
        wsService.on('post_updated', (data) => {
            setPosts(prev => prev.map(post => post._id === data._id ? data : post));
        });
        
        wsService.on('post_deleted', (data) => {
            setPosts(prev => prev.filter(post => post._id !== data.id));
        });

        loadPosts();

        return () => {
            wsService.disconnect();
        };
    }, []);

    useEffect(() => {
        const timer = setTimeout(() => loadPosts(), 500);
        return () => clearTimeout(timer);
    }, [search]);

    const loadPosts = async () => {
        try {
            setLoading(true);
            const res = await getPosts(1, search);
            setPosts(res.data.posts);
        } catch (err) {
            console.error(err);
        } finally {
            setLoading(false);
        }
    };

    const handleLike = async (postId) => {
        try {
            const res = await likePost(postId);
            setPosts(prev => prev.map(post =>
                post._id === postId ? { ...post, likes: res.data.likes } : post
            ));
        } catch (err) {
            console.error(err);
        }
    };

    const handleLogout = () => {
        wsService.disconnect();
        localStorage.removeItem('token');
        localStorage.removeItem('user');
        router.push('/login');
    };

    if (loading) return <div className="container"><div className="card">Loading...</div></div>;

    return (
        <div className="container">
            <div className="card" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap' }}>
                <h1>SocialCircle</h1>
                <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
                    <div className="online-badge">
                        <span className="online-dot"></span>
                        <span>{onlineCount} online</span>
                    </div>
                    <button onClick={() => router.push('/profile')} className="btn" style={{ background: '#48bb78', color: 'white' }}>Profile</button>
                    <button onClick={handleLogout} className="btn btn-danger">Logout</button>
                </div>
            </div>

            <div className="card">
                <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
                    <input 
                        type="text" 
                        placeholder="🔍 Search posts by title, content or tags..." 
                        value={search} 
                        onChange={(e) => setSearch(e.target.value)} 
                        style={{ flex: 1, marginBottom: 0 }} 
                    />
                    <button className="btn btn-primary" onClick={() => router.push('/posts/create')}>+ Create Post</button>
                </div>
            </div>

            {posts.length === 0 && !loading && (
                <div className="card" style={{ textAlign: 'center', color: '#718096' }}>
                    No posts found
                </div>
            )}

            {posts.map(post => (
                <div key={post._id} className="card">
                    <div className="post-author">
                        {post.author?.avatar ? (
                            <img src={post.author.avatar} alt="" className="post-author-avatar" />
                        ) : (
                            <div className="post-author-avatar" style={{ background: '#667eea', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'white' }}>
                                {post.author?.username?.[0]?.toUpperCase()}
                            </div>
                        )}
                        <div>
                            <div className="post-author-name">{post.author?.username}</div>
                            <div className="post-date">{new Date(post.createdAt).toLocaleDateString()}</div>
                        </div>
                        <button onClick={() => router.push(`/posts/${post._id}`)} style={{ marginLeft: 'auto', background: 'none', border: 'none', color: '#667eea', cursor: 'pointer' }}>
                            View →
                        </button>
                    </div>
                    <h3 style={{ marginBottom: '12px' }}>{post.title}</h3>
                    <p style={{ color: '#4a5568', lineHeight: '1.5' }}>{post.content.substring(0, 200)}...</p>
                    {post.image && <img src={post.image} alt="post" style={{ maxWidth: '100%', marginTop: '12px', borderRadius: '12px' }} />}
                    <div style={{ marginTop: '16px', display: 'flex', gap: '20px', alignItems: 'center' }}>
                        <button onClick={() => handleLike(post._id)} style={{ background: 'none', border: 'none', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '6px' }}>
                            ❤️ <span>{post.likes?.length || 0}</span>
                        </button>
                        <span style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>💬 {post.comments || 0}</span>
                    </div>
                    {post.tags?.length > 0 && (
                        <div style={{ marginTop: '12px', display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                            {post.tags.map(tag => <span key={tag} className="tag">#{tag}</span>)}
                        </div>
                    )}
                </div>
            ))}
        </div>
    );
}