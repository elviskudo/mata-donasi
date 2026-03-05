
import React from 'react';
import { Camera } from 'lucide-react';

interface AvatarProps {
    src?: string;
    name: string;
    size?: number;
    className?: string;
    onClick?: () => void;
    editable?: boolean;
}

const Avatar: React.FC<AvatarProps> = ({ src, name, size = 40, className, onClick, editable }) => {
    const initials = name
        .split(' ')
        .map((n) => n[0])
        .join('')
        .toUpperCase()
        .substring(0, 2);

    const containerStyle: React.CSSProperties = {
        width: size,
        height: size,
        borderRadius: '50%',
        overflow: 'hidden',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        background: src ? 'transparent' : 'linear-gradient(135deg, #10B981 0%, #059669 100%)',
        color: 'white',
        fontWeight: 'bold',
        fontSize: size * 0.4,
        cursor: onClick ? 'pointer' : 'default',
        boxShadow: '0 2px 8px rgba(16, 185, 129, 0.2)',
        border: '2px solid white',
        transition: 'all 0.3s ease',
        flexShrink: 0,
        position: 'relative'
    };

    return (
        <div
            className={className}
            style={containerStyle}
            onClick={onClick}
        >
            {src ? (
                <img
                    src={src}
                    alt={name}
                    style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                    onError={(e) => {
                        (e.target as HTMLImageElement).src = ''; // Fallback to initials on error
                    }}
                />
            ) : (
                <span>{initials}</span>
            )}

            {editable && (
                <div style={{
                    position: 'absolute',
                    bottom: 0,
                    right: 0,
                    left: 0,
                    background: 'rgba(0,0,0,0.4)',
                    height: '30%',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    color: 'white'
                }}>
                    <Camera size={size * 0.15} />
                </div>
            )}
        </div>
    );
};

export default Avatar;
