/* eslint-disable @next/next/no-img-element */
'use client';

import Link from 'next/link';
import { classNames } from 'primereact/utils';
import React, { forwardRef, useContext, useImperativeHandle, useRef, useState, useCallback } from 'react';
import { AppTopbarRef } from '@/types';
import { LayoutContext } from './context/layoutcontext';
import TokenModal from "../component/TokenModal";
import { useAuth } from '@/context/AuthContext';

const AppTopbar = forwardRef<AppTopbarRef>((props, ref) => {
    const { layoutConfig, layoutState, onMenuToggle, showProfileSidebar } = useContext(LayoutContext);
    const { user, isAuthenticated } = useAuth();
    const menubuttonRef = useRef(null);
    const topbarmenuRef = useRef(null);
    const topbarmenubuttonRef = useRef(null);
    const [showProfileMenu, setShowProfileMenu] = useState(false);

    useImperativeHandle(ref, () => ({
        menubutton: menubuttonRef.current,
        topbarmenu: topbarmenuRef.current,
        topbarmenubutton: topbarmenubuttonRef.current
    }));



    const getLoginUrl = () => {
        const baseUrl = process.env.NEXT_PUBLIC_API_URL || 'http://192.168.1.8:8000';
        return `${baseUrl}/auth/google/login`;
    };

    return (
        <div className="layout-topbar" >
            <Link href="/" className="layout-topbar-logo">
                <img 
                    src={`/layout/images/logo-${layoutConfig.colorScheme !== 'light' ? 'white' : 'dark'}.svg`} 
                    width="47.22px" 
                    height={'35px'} 
                    alt="logo" 
                />
                <span>Courses Portal</span>
            </Link>
            
            <TokenModal />

            {/* Profile Button */}
            <button 
                ref={topbarmenubuttonRef} 
                type="button" 
                className="p-link layout-topbar-menu-button layout-topbar-button" 
            >
                {isAuthenticated && user?.picture ? (
                    <img 
                        src={user.picture} 
                        alt={user.name} 
                        className="w-8 h-8 rounded-full object-cover"
                        referrerPolicy="no-referrer"
                    />
                ) : (
                    <i className="pi pi-user" />
                )}
            </button>

            {/* Profile Menu Component */}
            {/* <ProfileMenu 
                isOpen={showProfileMenu} 
                onClose={closeProfileMenu} 
            /> */}

            {/* Original topbar menu (hidden on mobile) */}
            <div ref={topbarmenuRef} className={classNames('layout-topbar-menu', { 'layout-topbar-menu-mobile-active': layoutState.profileSidebarVisible })}>
                <button type="button" className="p-link layout-topbar-button">
                    <i className="pi pi-calendar"></i>
                    <span>Calendar</span>
                </button>
                
                {isAuthenticated ? (
                    <>
                        <button 
                            type="button" 
                            className="p-link layout-topbar-button"
                        >
                            {user?.picture ? (
                                <Link href="/course/my-courses"><img 
                                    src={user.picture} 
                                    alt={user.name} 
                                    className="w-6 h-6 rounded-full object-cover"
                                    referrerPolicy="no-referrer"
                                /></Link>
                            ) : (
                                <i className="pi pi-user" />
                            )}
                            <span>Profile</span>
                        </button>
                        
                        {user?.is_admin && (
                            <Link href="/admin/courses">
                                <button type="button" className="p-link layout-topbar-button">
                                    <i className="pi pi-cog"></i>
                                    <span>Settings</span>
                                </button>
                            </Link>
                        )}
                    </>
                ) : (
                    <Link href={getLoginUrl()}>
                        <button type="button" className="p-link layout-topbar-button">
                            <i className="pi pi-sign-in"></i>
                            <span>Login</span>
                        </button>
                    </Link>
                )}
            </div>
        </div>
    );
});

AppTopbar.displayName = 'AppTopbar';

export default AppTopbar;