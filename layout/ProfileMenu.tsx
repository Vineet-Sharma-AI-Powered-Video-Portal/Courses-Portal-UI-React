/* eslint-disable @next/next/no-img-element */
'use client';

import Link from 'next/link';
import { useAuth } from '@/context/AuthContext';

interface ProfileMenuProps {
    isOpen: boolean;
    onClose: () => void;
}

const ProfileMenu = ({ isOpen, onClose }: ProfileMenuProps) => {
    const { user, isAuthenticated, logout } = useAuth();

    const handleLogout = () => {
        logout();
        onClose();
    };

    const getLoginUrl = () => {
        const baseUrl = process.env.NEXT_PUBLIC_API_BASE_URL || 'http://localhost:8000';
        return `${baseUrl}/api/v1/auth/google/login`;
    };

    if (!isOpen) return null;

    return (
        <div className="profile-menu absolute right-4 top-16 bg-white dark:bg-gray-900 shadow-lg rounded-lg border border-gray-200 dark:border-gray-700 z-50 min-w-64">
            {isAuthenticated && user ? (
                <>
                    {/* User Info Section */}
                    <div className="p-4 border-b border-gray-200 dark:border-gray-700">
                        <div className="flex items-center space-x-3">
                            <img 
                                src={user.picture} 
                                alt={user.name} 
                                className="w-10 h-10 rounded-full object-cover"
                                referrerPolicy="no-referrer"
                            />
                            <div className="flex-1 min-w-0">
                                <p className="text-sm font-semibold text-gray-900 dark:text-white truncate">
                                    {user.name}
                                </p>
                                <p className="text-sm text-gray-500 dark:text-gray-400 truncate">
                                    {user.email}
                                </p>
                                {user.roles && user.roles.length > 0 && (
                                    <div className="flex flex-wrap gap-1 mt-1">
                                        {user.roles.map((role) => (
                                            <span 
                                                key={role}
                                                className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200"
                                            >
                                                {role}
                                            </span>
                                        ))}
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>

                    {/* Menu Items */}
                    <div className="p-2">
                        <Link href="/profile">
                            <button 
                                type="button" 
                                className="w-full flex items-center px-3 py-2 text-sm text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-md transition-colors"
                                onClick={onClose}
                            >
                                <i className="pi pi-user mr-3" />
                                <span>Profile</span>
                            </button>
                        </Link>
                        
                        <Link href="/settings">
                            <button 
                                type="button" 
                                className="w-full flex items-center px-3 py-2 text-sm text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-md transition-colors"
                                onClick={onClose}
                            >
                                <i className="pi pi-cog mr-3" />
                                <span>Settings</span>
                            </button>
                        </Link>

                        {user.is_admin && (
                            <Link href="/admin">
                                <button 
                                    type="button" 
                                    className="w-full flex items-center px-3 py-2 text-sm text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-md transition-colors"
                                    onClick={onClose}
                                >
                                    <i className="pi pi-shield mr-3" />
                                    <span>Admin Dashboard</span>
                                </button>
                            </Link>
                        )}
                    </div>

                    {/* Separator */}
                    <div className="border-t border-gray-200 dark:border-gray-700 my-1" />

                    {/* Logout Button */}
                    <div className="p-2">
                        <button 
                            type="button" 
                            className="w-full flex items-center px-3 py-2 text-sm text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-md transition-colors"
                            onClick={handleLogout}
                        >
                            <i className="pi pi-sign-out mr-3" />
                            <span>Logout</span>
                        </button>
                    </div>
                </>
            ) : (
                /* Login Section for non-authenticated users */
                <div className="p-4">
                    <div className="text-center mb-3">
                        <p className="text-sm text-gray-600 dark:text-gray-400 mb-4">
                            Please log in to access your account
                        </p>
                        
                        <Link 
                            href={getLoginUrl()}
                            className="w-full inline-flex items-center justify-center px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium rounded-md transition-colors"
                            onClick={onClose}
                        >
                            <i className="pi pi-google mr-2" />
                            <span>Login with Google</span>
                        </Link>
                    </div>
                    
                    <div className="border-t border-gray-200 dark:border-gray-700 pt-3">
                        <Link href="/auth/login">
                            <button 
                                type="button" 
                                className="w-full flex items-center justify-center px-3 py-2 text-sm text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-md transition-colors"
                                onClick={onClose}
                            >
                                <i className="pi pi-key mr-2" />
                                <span>Other login options</span>
                            </button>
                        </Link>
                    </div>
                </div>
            )}
        </div>
    );
};

export default ProfileMenu;