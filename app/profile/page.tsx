/* eslint-disable @next/next/no-img-element */
'use client';

import { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from 'primereact/button';
import { InputText } from 'primereact/inputtext';
import { Card } from 'primereact/card';
import { Toast } from 'primereact/toast';
import { Message } from 'primereact/message';
import { Divider } from 'primereact/divider';
import { ProgressSpinner } from 'primereact/progressspinner';
import { Tag } from 'primereact/tag';
import { useAuth } from '@/context/AuthContext';
import { fetchWithAuth } from '@/utils/fetchWithAuth';

// Move to types
interface UserProfile {
  email: string;
  username: string;
  name: string;
  provider: string;
  roles: string[];
  is_active: boolean;
  email_verified: boolean;
  created_at: string;
  last_login: string;
}

export default function ProfilePage() {
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [editing, setEditing] = useState(false);
  const [formData, setFormData] = useState({
    name: '',
    username: ''
  });
  const [error, setError] = useState<string | null>(null);
  
  const toast = useRef<Toast>(null);
  const router = useRouter();
  const { user, token, isAuthenticated, isLoading } = useAuth();

  useEffect(() => {
    if (!isAuthenticated && !isLoading) {
      router.push('/auth/login');
      return;
    }
    loadProfile();
  }, [isAuthenticated, router]);

  const loadProfile = async () => {
    try {
      setLoading(true);
      setError(null);
      
      const response = await fetchWithAuth('http://192.168.1.8:8000/api/v1/auth/local/profile');
      
      if (!response.ok) {
        throw new Error('Failed to load profile');
      }
      
      const profileData = await response.json();
      setProfile(profileData);
      setFormData({
        name: profileData.name || '',
        username: profileData.username || ''
      });
    } catch (err) {
      console.error('Error loading profile:', err);
      setError('Failed to load profile data');
      toast.current?.show({
        severity: 'error',
        summary: 'Error',
        detail: 'Failed to load profile data',
        life: 3000,
      });
    } finally {
      setLoading(false);
    }
  };

  const handleEdit = () => {
    setEditing(true);
  };

  const handleCancel = () => {
    setEditing(false);
    if (profile) {
      setFormData({
        name: profile.name || '',
        username: profile.username || ''
      });
    }
  };

  const handleSave = async () => {
    if (!formData.name.trim() || !formData.username.trim()) {
      toast.current?.show({
        severity: 'error',
        summary: 'Error',
        detail: 'Name and username are required',
        life: 3000,
      });
      return;
    }

    try {
      setSaving(true);
      
      const response = await fetchWithAuth('http://192.168.1.8:8000/api/v1/auth/local/profile', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          name: formData.name.trim(),
          username: formData.username.trim()
        })
      });

      if (!response.ok) {
        throw new Error('Failed to update profile');
      }

      const result = await response.json();
      
      setProfile(prev => prev ? { ...prev, ...result.user } : null);
      setEditing(false);
      
      toast.current?.show({
        severity: 'success',
        summary: 'Success',
        detail: result.message || 'Profile updated successfully',
        life: 3000,
      });
    } catch (err) {
      console.error('Error updating profile:', err);
      toast.current?.show({
        severity: 'error',
        summary: 'Error',
        detail: 'Failed to update profile',
        life: 3000,
      });
    } finally {
      setSaving(false);
    }
  };

  const handleInputChange = (field: string, value: string) => {
    setFormData(prev => ({
      ...prev,
      [field]: value
    }));
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const getProviderIcon = (provider: string) => {
    switch (provider) {
      case 'google':
        return 'pi pi-google';
      case 'local':
        return 'pi pi-user';
      default:
        return 'pi pi-shield';
    }
  };

  const getProviderLabel = (provider: string) => {
    switch (provider) {
      case 'google':
        return 'Google';
      case 'local':
        return 'Local Account';
      default:
        return provider;
    }
  };

  if (!isAuthenticated) {
    return (
      <div className="flex justify-content-center align-items-center min-h-screen">
        <ProgressSpinner />
      </div>
    );
  }

  if (loading) {
    return (
      <div className="flex justify-content-center align-items-center min-h-screen">
        <ProgressSpinner />
      </div>
    );
  }

  return (
    <div className="container mx-auto p-4 max-w-4xl">
      <Toast ref={toast} />
      
      {/* Header */}
      <div className="mb-4">
        <h1 className="text-3xl font-bold text-900 mb-2">User Profile</h1>
        <p className="text-600">Manage your account information and preferences</p>
      </div>

      {error && (
        <Message 
          severity="error" 
          text={error} 
          className="w-full mb-4" 
        />
      )}

      <div className="grid">
        {/* Profile Information Card */}
        <div className="col-12 lg:col-8">
          <Card title="Profile Information" className="mb-4">
            <div className="grid formgrid p-fluid">
              {/* Email (Read-only) */}
              <div className="field col-12 mb-4">
                <label htmlFor="email" className="block text-900 font-medium mb-2">
                  Email Address
                </label>
                <InputText
                  id="email"
                  value={profile?.email || ''}
                  className="w-full"
                  readOnly
                  disabled
                />
                <small className="text-500">
                  Email cannot be changed. Contact support if you need to update your email.
                </small>
              </div>

              {/* Name */}
              <div className="field col-12 md:col-6 mb-4">
                <label htmlFor="name" className="block text-900 font-medium mb-2">
                  Full Name <span className="text-red-500">*</span>
                </label>
                <InputText
                  id="name"
                  value={formData.name}
                  onChange={(e) => handleInputChange('name', e.target.value)}
                  className="w-full"
                  disabled={!editing}
                  placeholder="Enter your full name"
                />
              </div>

              {/* Username */}
              <div className="field col-12 md:col-6 mb-4">
                <label htmlFor="username" className="block text-900 font-medium mb-2">
                  Username <span className="text-red-500">*</span>
                </label>
                <InputText
                  id="username"
                  value={formData.username}
                  onChange={(e) => handleInputChange('username', e.target.value)}
                  className="w-full"
                  disabled={!editing}
                  placeholder="Enter your username"
                />
              </div>

              {/* Action Buttons */}
              <div className="field col-12 flex gap-2 mt-4">
                {!editing ? (
                  <Button
                    label="Edit Profile"
                    icon="pi pi-pencil"
                    onClick={handleEdit}
                    className="p-button-primary"
                  />
                ) : (
                  <>
                    <Button
                      label="Save Changes"
                      icon="pi pi-check"
                      onClick={handleSave}
                      loading={saving}
                      className="p-button-success"
                    />
                    <Button
                      label="Cancel"
                      icon="pi pi-times"
                      onClick={handleCancel}
                      className="p-button-secondary"
                      disabled={saving}
                    />
                  </>
                )}
              </div>
            </div>
          </Card>
        </div>

        {/* Account Status Card */}
        <div className="col-12 lg:col-4">
          <Card title="Account Status" className="mb-4">
            <div className="flex flex-column gap-3">
              {/* Provider */}
              <div className="flex align-items-center justify-content-between">
                <span className="text-600">Login Provider</span>
                <div className="flex align-items-center gap-2">
                  <i className={getProviderIcon(profile?.provider || '')} />
                  <span className="font-medium">{getProviderLabel(profile?.provider || '')}</span>
                </div>
              </div>

              <Divider />

              {/* Email Verification Status */}
              <div className="flex align-items-center justify-content-between">
                <span className="text-600">Email Verification</span>
                {profile?.email_verified ? (
                  <Tag value="Verified" severity="success" icon="pi pi-check" />
                ) : (
                  <Tag value="Not Verified" severity="warning" icon="pi pi-exclamation-triangle" />
                )}
              </div>

              {/* Account Status */}
              <div className="flex align-items-center justify-content-between">
                <span className="text-600">Account Status</span>
                {profile?.is_active ? (
                  <Tag value="Active" severity="success" icon="pi pi-check-circle" />
                ) : (
                  <Tag value="Inactive" severity="danger" icon="pi pi-times-circle" />
                )}
              </div>

              <Divider />

              {/* Roles */}
              <div>
                <span className="text-600 block mb-2">Roles</span>
                <div className="flex flex-wrap gap-1">
                  {profile?.roles?.map((role) => (
                    <Tag 
                      key={role} 
                      value={role} 
                      className="capitalize"
                      severity={role === 'admin' ? 'danger' : role === 'instructor' ? 'warning' : 'info'}
                    />
                  ))}
                </div>
              </div>
            </div>
          </Card>

          {/* Account Details Card */}
          <Card title="Account Details">
            <div className="flex flex-column gap-3">
              {/* Member Since */}
              <div className="flex align-items-center justify-content-between">
                <span className="text-600">Member Since</span>
                <span className="font-medium text-sm">
                  {profile?.created_at ? formatDate(profile.created_at) : 'N/A'}
                </span>
              </div>

              <Divider />

              {/* Last Login */}
              <div className="flex align-items-center justify-content-between">
                <span className="text-600">Last Login</span>
                <span className="font-medium text-sm">
                  {profile?.last_login ? formatDate(profile.last_login) : 'N/A'}
                </span>
              </div>

              <Divider />

              {/* Quick Actions */}
              <div>
                <span className="text-600 block mb-2">Quick Actions</span>
                <div className="flex flex-column gap-2">
                  <Button 
                    label="Change Password" 
                    icon="pi pi-key" 
                    className="p-button-outlined p-button-secondary w-full"
                    disabled
                    tooltip="Coming soon"
                  />
                  <Button 
                    label="Resend Verification Email" 
                    icon="pi pi-envelope" 
                    className="p-button-outlined p-button-help w-full"
                    disabled={profile?.email_verified}
                    tooltip={profile?.email_verified ? "Email already verified" : "Coming soon"}
                  />
                </div>
              </div>
            </div>
          </Card>
        </div>
      </div>

      {/* Security Notice */}
      {!profile?.email_verified && (
        <Message 
          severity="warn" 
          className="w-full mt-4" 
          text="Your email address is not verified. Please verify your email to access all features." 
        />
      )}
    </div>
  );
}