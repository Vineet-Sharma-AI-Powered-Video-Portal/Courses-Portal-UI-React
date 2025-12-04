// layout/AppTopbar.tsx
/* eslint-disable @next/next/no-img-element */
'use client';

import Link from 'next/link';
import { classNames } from 'primereact/utils';
import React, { forwardRef, useContext, useImperativeHandle, useRef, useState, useCallback } from 'react';
import { AppTopbarRef } from '@/types';
import { LayoutContext } from './context/layoutcontext';
import TokenModal from "../component/TokenModal";
import { useAuth } from '@/context/AuthContext';
import ProfileMenu from '@/component/ProfileMenu';

const AppTopbar = forwardRef<AppTopbarRef>((props, ref) => {
    const { layoutConfig, layoutState, onMenuToggle, showProfileSidebar } = useContext(LayoutContext);
    const { user, isAuthenticated } = useAuth();
    const menubuttonRef = useRef(null);
    const topbarmenuRef = useRef(null);
    const topbarmenubuttonRef = useRef(null);
    const profileButtonRef = useRef<HTMLButtonElement>(null);
    const [showProfileMenu, setShowProfileMenu] = useState(false);

    useImperativeHandle(ref, () => ({
        menubutton: menubuttonRef.current,
        topbarmenu: topbarmenuRef.current,
        topbarmenubutton: topbarmenubuttonRef.current
    }));

    const handleProfileClick = useCallback(() => {
        setShowProfileMenu(prev => !prev);
    }, []);

    const closeProfileMenu = useCallback(() => {
        setShowProfileMenu(false);
    }, []);

    return (
        <div className="layout-topbar">
            {/* Logo on the left */}
            <Link href="/" className="layout-topbar-logo">
                <img 
                    src={`/layout/images/logo-${layoutConfig.colorScheme !== 'light' ? 'white' : 'dark'}.svg`} 
                    width="47.22px" 
                    height={'35px'} 
                    alt="logo" 
                />
                <span>Courses Portal</span>
            </Link>

            {/* Center navigation */}
            <div className="layout-topbar-nav">
                <Link href="/" className="nav-link">
                    Home
                </Link>
                {isAuthenticated && (
                    <Link href="/course/my-courses" className="nav-link">
                        My Courses
                    </Link>
                )}
                {isAuthenticated && user?.is_admin && (
                    <Link href="/admin" className="nav-link">
                        Admin
                    </Link>
                )}
                {isAuthenticated && (
                    <Link href="/profile" className="nav-link">
                        Profile
                    </Link>
                )}
            </div>

            {/* Right side actions */}
            <div className="layout-topbar-actions">
                <TokenModal />
                
                {/* Profile dropdown */}
                <div className="profile-dropdown-container">
                    <button 
                        ref={profileButtonRef}
                        type="button" 
                        className="profile-button"
                        onClick={handleProfileClick}
                    >
                        {isAuthenticated && user?.picture ? (
                            <img 
                                src={user.picture} 
                                alt={user.name} 
                                className="profile-avatar"
                                referrerPolicy="no-referrer"
                            />
                        ) : (
                            <div className="profile-avatar-placeholder">
                                <i className="pi pi-user" />
                            </div>
                        )}
                        <span className="profile-name">
                            {isAuthenticated ? (user?.name?.split(' ')[0] || 'Profile') : 'Login'}
                        </span>
                        <i className={`pi pi-chevron-down ${showProfileMenu ? 'rotate-180' : ''}`} />
                    </button>

                    <ProfileMenu 
                        isOpen={showProfileMenu}
                        onClose={closeProfileMenu}
                        anchorRef={profileButtonRef}
                    />
                </div>
            </div>

            {/* Mobile menu button */}
            <button 
                ref={menubuttonRef}
                type="button"
                className="layout-topbar-menu-button"
                onClick={onMenuToggle}
            >
                <i className="pi pi-bars"></i>
            </button>
        </div>
    );
});

AppTopbar.displayName = 'AppTopbar';

export default AppTopbar;