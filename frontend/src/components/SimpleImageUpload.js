'use client';

import { useState } from 'react';

const API_URL = process.env.NEXT_PUBLIC_API_URL;

export default function SimpleImageUpload({ onImageUploaded }) {
    const [imageUrl, setImageUrl] = useState('');
    const [uploading, setUploading] = useState(false);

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
                setImageUrl(data.url);
                if (onImageUploaded) onImageUploaded(data.url);
                alert('✅ Image uploaded!');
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
        <div style={{ marginBottom: '12px' }}>
            {imageUrl && (
                <img 
                    src={imageUrl} 
                    alt="Preview" 
                    style={{ maxWidth: '100%', marginBottom: '10px', borderRadius: '8px' }}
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
                {uploading ? 'Uploading...' : '📸 Upload Image'}
                <input
                    type="file"
                    accept="image/*"
                    onChange={handleFileChange}
                    disabled={uploading}
                    style={{ display: 'none' }}
                />
            </label>
        </div>
    );
}