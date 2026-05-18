'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { createPost } from '../../../lib/api';
import SimpleImageUpload from '../../../components/SimpleImageUpload';

export default function CreatePostPage() {
    const router = useRouter();
    const [title, setTitle] = useState('');
    const [content, setContent] = useState('');
    const [tags, setTags] = useState('');
    const [imageUrl, setImageUrl] = useState('');
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');

    const handleSubmit = async (e) => {
        e.preventDefault();
        setLoading(true);
        setError('');

        try {
            const tagArray = tags.split(',').map(t => t.trim()).filter(t => t);
            await createPost({ 
                title, 
                content, 
                tags: tagArray, 
                image: imageUrl
            });
            router.push('/');
        } catch (err) {
            setError(err.response?.data?.error || 'Failed to create post');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="container">
            <div className="card">
                <h1>Create New Post</h1>
                {error && <div style={{ background: '#fed7d7', color: '#c53030', padding: '12px', borderRadius: '8px', marginBottom: '16px' }}>{error}</div>}
                <form onSubmit={handleSubmit}>
                    <input
                        type="text"
                        placeholder="Title"
                        value={title}
                        onChange={(e) => setTitle(e.target.value)}
                        required
                    />
                    <textarea
                        placeholder="Content"
                        value={content}
                        onChange={(e) => setContent(e.target.value)}
                        rows={10}
                        required
                    />
                    <input
                        type="text"
                        placeholder="Tags (comma separated)"
                        value={tags}
                        onChange={(e) => setTags(e.target.value)}
                    />
                    
                    <SimpleImageUpload onImageUploaded={(url) => setImageUrl(url)} />
                    
                    {imageUrl && (
                        <div style={{ marginTop: '10px' }}>
                            <img src={imageUrl} alt="preview" style={{ maxWidth: '200px', borderRadius: '8px' }} />
                        </div>
                    )}
                    
                    <button type="submit" className="btn btn-primary" style={{ width: '100%' }} disabled={loading}>
                        {loading ? 'Creating...' : 'Create Post'}
                    </button>
                </form>
            </div>
        </div>
    );
}