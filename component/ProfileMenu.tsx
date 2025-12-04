// component/ProfileMenu.tsx
'use client';

import React, { useState, useRef, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/component/ToastProvider';
import { getTokenTimeLeft, getRefreshToken } from '@/utils/tokenStore';
import Link from 'next/link';

interface ProfileMenuProps {
    isOpen: boolean;
    onClose: () => void;
    anchorRef: React.RefObject<HTMLElement>;
}

const ProfileMenu: React.FC<ProfileMenuProps> = ({ isOpen, onClose, anchorRef }) => {
    const router = useRouter();
    const { user, isAuthenticated, logout, refreshTokenFunction } = useAuth();
    const { showToast } = useToast();
    const [tokenTimeLeft, setTokenTimeLeft] = useState<number>(0);
    const menuRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        if (isOpen) {
            const timeLeft = getTokenTimeLeft();
            setTokenTimeLeft(timeLeft || 0);
            
            const interval = setInterval(() => {
                const updatedTimeLeft = getTokenTimeLeft();
                setTokenTimeLeft(updatedTimeLeft || 0);
            }, 1000);
            
            return () => clearInterval(interval);
        }
    }, [isOpen]);

    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (menuRef.current && !menuRef.current.contains(event.target as Node) &&
                anchorRef.current && !anchorRef.current.contains(event.target as Node)) {
                onClose();
            }
        };

        if (isOpen) {
            document.addEventListener('mousedown', handleClickOutside);
        }

        return () => {
            document.removeEventListener('mousedown', handleClickOutside);
        };
    }, [isOpen, onClose, anchorRef]);

    const formatTime = (ms: number): string => {
        if (ms <= 0) return 'Expired';
        
        const minutes = Math.floor(ms / 60000);
        const seconds = Math.floor((ms % 60000) / 1000);
        
        return `${minutes}:${seconds.toString().padStart(2, '0')}`;
    };

    const handleRefreshToken = async () => {
        try {
            const refreshToken = getRefreshToken();
            
            if (!refreshToken) {
                showToast('error', 'No Refresh Token', 'Please login again');
                return;
            }
            
            const newToken = await refreshTokenFunction();
            if (newToken) {
                showToast('success', 'Token Refreshed', 'Your token has been refreshed successfully');
                const timeLeft = getTokenTimeLeft();
                setTokenTimeLeft(timeLeft || 0);
            } else {
                showToast('error', 'Refresh Failed', 'Failed to refresh token');
            }
        } catch (error) {
            console.error('Refresh token error:', error);
            showToast('error', 'Refresh Failed', 'Failed to refresh token');
        }
    };

    const handleLogout = () => {
        logout();
        onClose();
        router.push('/');
        showToast('success', 'Logged Out', 'You have been logged out successfully');
    };

    if (!isOpen) return null;

    return (
        <>
            <div 
                className="profile-menu-backdrop"
                onClick={onClose}
            />
            
            <div
                ref={menuRef}
                className="profile-menu"
            >
                {isAuthenticated && user && (
                    <div className="profile-menu-header">
                        <div className="profile-info">
                            {user.picture && (
                                <img
                                    src={user.picture}
                                    alt={user.name || 'User'}
                                    className="profile-avatar-large"
                                    referrerPolicy="no-referrer"
                                />
                            )}
                            <div className="profile-details">
                                <div className="profile-name">{user.name || 'User'}</div>
                                <div className="profile-email">{user.email}</div>
                                <div className="profile-role">
                                    {user.is_admin ? 'Admin' : 'Learner'}
                                </div>
                            </div>
                        </div>
                        
                        <div className="token-timer">
                            <div className="timer-header">
                                <span>Session expires in:</span>
                                <span className={`timer-value ${tokenTimeLeft < 300000 ? 'text-danger' : 'text-success'}`}>
                                    {formatTime(tokenTimeLeft)}
                                </span>
                            </div>
                            <div className="progress-bar">
                                <div 
                                    className={`progress-fill ${tokenTimeLeft < 300000 ? 'bg-danger' : 'bg-success'}`}
                                    style={{
                                        width: `${Math.min(100, (tokenTimeLeft / (15 * 60 * 1000)) * 100)}%`
                                    }}
                                ></div>
                            </div>
                            <button
                                onClick={handleRefreshToken}
                                className="refresh-button"
                            >
                                <i className="pi pi-refresh"></i>
                                Refresh Session
                            </button>
                        </div>
                    </div>
                )}

                <div className="profile-menu-items">
                    {!isAuthenticated ? (
                        <Link
                            href="/auth/login"
                            onClick={onClose}
                            className="profile-menu-item"
                        >
                            <i className="pi pi-sign-in"></i>
                            <div>
                                <div className="item-title">Login</div>
                                <div className="item-description">Access your account</div>
                            </div>
                        </Link>
                    ) : (
                        <>
                            <Link
                                href="/course/my-courses"
                                onClick={onClose}
                                className="profile-menu-item"
                            >
                                <i className="pi pi-book"></i>
                                <div>
                                    <div className="item-title">My Courses</div>
                                    <div className="item-description">Continue learning</div>
                                </div>
                            </Link>
                            
                            <Link
                                href="/profile"
                                onClick={onClose}
                                className="profile-menu-item"
                            >
                                <i className="pi pi-user"></i>
                                <div>
                                    <div className="item-title">My Profile</div>
                                    <div className="item-description">View & edit profile</div>
                                </div>
                            </Link>
                            
                            {user?.is_admin && (
                                <Link
                                    href="/admin"
                                    onClick={onClose}
                                    className="profile-menu-item"
                                >
                                    <i className="pi pi-cog"></i>
                                    <div>
                                        <div className="item-title">Admin Panel</div>
                                        <div className="item-description">Manage courses & users</div>
                                    </div>
                                </Link>
                            )}
                            
                            <div className="profile-menu-divider"></div>
                            
                            <button
                                onClick={handleLogout}
                                className="profile-menu-item logout-item"
                            >
                                <i className="pi pi-sign-out"></i>
                                <div>
                                    <div className="item-title">Logout</div>
                                    <div className="item-description">End your session</div>
                                </div>
                            </button>
                        </>
                    )}
                </div>

                {isAuthenticated && (
                    <div className="profile-menu-footer">
                        <div className="footer-text">
                            Account Status: <span className="status-active">Active</span>
                        </div>
                    </div>
                )}
            </div>
        </>
    );
};

export default ProfileMenu;