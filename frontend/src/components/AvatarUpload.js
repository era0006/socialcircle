'use client';

import { useState } from 'react';

const API_URL = process.env.NEXT_PUBLIC_API_URL;

export default function AvatarUpload({ currentAvatar, onUploadComplete }) {
    const [uploading, setUploading] = useState(false);
    const [avatarUrl, setAvatarUrl] = useState(currentAvatar || '');

    const handleFileChange = async (e) => {
        const file = e.target.files[0];
        if (!file) return;

        const formData = new FormData();
        formData.append('file', file);
        setUploading(true);

        try {
            const token = localStorage.getItem('token');
            const res = await fetch(`${API_URL}/upload`, {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${token}`,
                },
                body: formData,
            });

            const data = await res.json();

            if (data.success) {
                setAvatarUrl(data.url);
                if (onUploadComplete) onUploadComplete(data.url);
                alert('✅ Avatar uploaded!');
            } else {
                alert('Upload failed');
            }
        } catch (err) {
            alert('Upload failed: ' + err.message);
        } finally {
            setUploading(false);
        }
    };

    return (
        <div style={{ textAlign: 'center' }}>
            {avatarUrl && (
                <img 
                    src={avatarUrl} 
                    alt="Avatar" 
                    style={{ width: '100px', height: '100px', borderRadius: '50%', objectFit: 'cover', marginBottom: '10px' }}
                />
            )}
            <label style={{
                display: 'inline-block',
                background: '#4f7cff',
                color: 'white',
                padding: '8px 16px',
                borderRadius: '8px',
                cursor: 'pointer',
                fontSize: '14px',
                fontWeight: '600',
            }}>
                {uploading ? 'Uploading...' : '📸 Upload Avatar'}
                <input
                    type="file"
                    accept="image/*"
                    onChange={handleFileChange}
                    disabled={uploading}
                    style={{ display: 'none' }}
                />
            </label>
            {uploading && <p>Uploading...</p>}
        </div>
    );
}