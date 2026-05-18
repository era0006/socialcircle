'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { getMe, updateProfile } from '../../lib/api';
import AvatarUpload from '../../components/AvatarUpload';

export default function ProfilePage() {
    const router = useRouter();
    const [user, setUser] = useState(null);
    const [loading, setLoading] = useState(true);
    const [editMode, setEditMode] = useState(false);
    const [bio, setBio] = useState('');

    useEffect(() => {
        const token = localStorage.getItem('token');
        if (!token) {
            router.push('/login');
            return;
        }
        loadUser();
    }, []);

    const loadUser = async () => {
        try {
            const res = await getMe();
            setUser(res.data);
            setBio(res.data.bio || '');
        } catch (err) {
            console.error('Failed to load user:', err);
        } finally {
            setLoading(false);
        }
    };

    const handleAvatarUpload = async (url) => {
        try {
            await updateProfile({ avatar: url });
            setUser({ ...user, avatar: url });
        } catch (err) {
            console.error('Failed to update avatar:', err);
        }
    };

    const handleUpdateBio = async () => {
        try {
            await updateProfile({ bio });
            setUser({ ...user, bio });
            setEditMode(false);
        } catch (err) {
            console.error('Failed to update bio:', err);
        }
    };

    if (loading) return <div className="container"><div className="card">Loading...</div></div>;

    return (
        <div className="container">
            <div className="card" style={{ textAlign: 'center' }}>
                <h1>Profile</h1>
                
                <AvatarUpload currentAvatar={user?.avatar} onUploadComplete={handleAvatarUpload} />
                
                <h2 style={{ marginTop: '16px' }}>{user?.username}</h2>
                <p style={{ color: '#718096', marginBottom: '16px' }}>{user?.email}</p>
                
                {!editMode ? (
                    <div style={{ marginBottom: '20px' }}>
                        <p><strong>Bio:</strong> {user?.bio || 'No bio yet'}</p>
                        <button onClick={() => setEditMode(true)} className="btn btn-primary" style={{ marginTop: '8px' }}>
                            Edit Bio
                        </button>
                    </div>
                ) : (
                    <div style={{ marginBottom: '20px' }}>
                        <textarea
                            value={bio}
                            onChange={(e) => setBio(e.target.value)}
                            rows={3}
                            placeholder="Write something about yourself..."
                            style={{ marginBottom: '8px' }}
                        />
                        <div style={{ display: 'flex', gap: '8px', justifyContent: 'center' }}>
                            <button onClick={handleUpdateBio} className="btn btn-primary">Save</button>
                            <button onClick={() => setEditMode(false)} className="btn" style={{ background: '#e2e8f0' }}>Cancel</button>
                        </div>
                    </div>
                )}
                
                <div style={{ display: 'flex', gap: '12px', justifyContent: 'center', marginTop: '16px' }}>
                    <button onClick={() => router.push('/')} className="btn btn-primary">Back to Home</button>
                    <button onClick={() => router.push('/posts/create')} className="btn" style={{ background: '#48bb78', color: 'white' }}>Create Post</button>
                </div>
            </div>
        </div>
    );
}