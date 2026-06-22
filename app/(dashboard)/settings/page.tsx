'use client';

import { useState, useEffect, useRef } from 'react';
import {
  User, Building2, CreditCard, Bell, Shield,
  Camera, Save, Trash2, Mail, Phone, MapPin,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Avatar } from '@/components/ui/avatar';
import { Spinner } from '@/components/ui/spinner';
import { ScrollAnimate } from '@/components/ui/scroll-animate';
import { Modal } from '@/components/ui/modal';
import { useAuth } from '@/hooks/use-auth';
import { updateUserName, updateUserPrefs } from '@/lib/auth';
import { uploadImage } from '@/lib/cloudinary';
import toast from 'react-hot-toast';
import { cn } from '@/lib/utils';

type Tab = 'profile' | 'business' | 'billing' | 'notifications' | 'account';

const tabs = [
  { id: 'profile' as Tab, label: 'Profile', icon: User },
  { id: 'business' as Tab, label: 'Business', icon: Building2 },
  { id: 'billing' as Tab, label: 'Billing', icon: CreditCard },
  { id: 'notifications' as Tab, label: 'Notifications', icon: Bell },
  { id: 'account' as Tab, label: 'Account', icon: Shield },
];

export default function SettingsPage() {
  const { user, refreshUser } = useAuth();
  const [activeTab, setActiveTab] = useState<Tab>('profile');
  const [userState, setUserState] = useState({ name: '', email: '', phone: '', businessName: '', trade: 'electrician', serviceArea: '' });
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [avatarUploading, setAvatarUploading] = useState(false);
  const [avatarPreview, setAvatarPreview] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (user && !isSaving) {
      setUserState(prev => ({
        ...prev,
        name: user.name || '',
        email: user.email || '',
        businessName: user.businessName || '',
        trade: user.trade || 'electrician',
        serviceArea: user.serviceArea || '',
        phone: user.phone || '',
      }));
      setAvatarPreview(user.avatarUrl || null);
    }
  }, [user, isSaving]);

  const handleSave = async () => {
    if (isSaving) return;
    setIsSaving(true);
    try {
      if (userState.name && userState.name !== (user?.name || '')) {
        await updateUserName(userState.name);
      }
      await updateUserPrefs({
        businessName: userState.businessName,
        trade: userState.trade as 'electrician' | 'plumber' | 'hvac' | 'general',
        serviceArea: userState.serviceArea,
        phone: userState.phone,
      });
      // Sync user state from DB so the UI reflects persisted data
      await refreshUser();
      toast.success('Settings saved!');
    } catch (error) {
      console.error('Failed to save settings:', error);
      toast.error('Failed to save settings');
    } finally {
      setIsSaving(false);
    }
  };

  const handleAvatarChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Validate file type
    const allowedTypes = ['image/jpeg', 'image/png', 'image/webp'];
    if (!allowedTypes.includes(file.type)) {
      toast.error('Invalid file type. Please upload a JPG, PNG, or WebP image.');
      return;
    }

    // Validate file size (max 2MB)
    const maxSize = 2 * 1024 * 1024;
    if (file.size > maxSize) {
      toast.error('File is too large. Maximum size is 2MB.');
      return;
    }

    // Create local preview immediately
    const localPreview = URL.createObjectURL(file);
    setAvatarPreview(localPreview);
    setAvatarUploading(true);

    try {
      const result = await uploadImage(file);
      // Update user prefs with avatar URL
      await updateUserPrefs({ avatarUrl: result.url });
      // Update local state with the permanent URL
      setAvatarPreview(result.url);
      toast.success('Profile photo updated');
      // Refresh user to sync across the entire app
      await refreshUser();
    } catch (error) {
      console.error('Avatar upload failed:', error);
      const errorMessage = error instanceof Error ? error.message : 'Failed to upload image.';
      toast.error(errorMessage);
      // Revert to previous avatar on error
      setAvatarPreview(user?.avatarUrl || null);
    } finally {
      setAvatarUploading(false);
      // Reset file input so same file can be selected again
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
      // Revoke the local object URL to free memory
      URL.revokeObjectURL(localPreview);
    }
  };

  const handleAvatarRemove = async () => {
    setAvatarUploading(true);
    try {
      await updateUserPrefs({ avatarUrl: '' });
      setAvatarPreview(null);
      toast.success('Profile photo removed');
      await refreshUser();
    } catch (error) {
      console.error('Failed to remove avatar:', error);
      toast.error('Failed to remove photo');
    } finally {
      setAvatarUploading(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <ScrollAnimate>
        <h1 className="text-2xl font-bold text-neutral-900 dark:text-white">Settings</h1>
      </ScrollAnimate>

      <ScrollAnimate delay={0.1}>
        <div className="flex gap-2 overflow-x-auto pb-2 lg:pb-0 lg:flex-col lg:w-48 shrink-0">
          {tabs.map(tab => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={cn(
                'flex items-center gap-2 px-3 py-2.5 rounded-lg text-sm font-medium whitespace-nowrap transition-colors',
                activeTab === tab.id
                  ? 'bg-brand-500/10 text-brand-600 dark:text-brand-400'
                  : 'text-neutral-500 hover:bg-neutral-100 dark:hover:bg-neutral-800'
              )}
            >
              <tab.icon className="h-4 w-4" />
              {tab.label}
            </button>
          ))}
        </div>
      </ScrollAnimate>

      <ScrollAnimate delay={0.15}>
        <Card>
          {activeTab === 'profile' && (
            <div className="space-y-6">
              <h2 className="text-lg font-semibold text-neutral-900 dark:text-white">Profile</h2>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={handleAvatarChange}
                className="hidden"
                aria-label="Upload profile photo"
              />
              <div className="flex items-center gap-4">
                <div className="relative">
                  <Avatar
                    src={avatarPreview}
                    name={userState.name}
                    size="lg"
                    className={cn(avatarUploading && 'opacity-50')}
                  />
                  {avatarUploading && (
                    <div className="absolute inset-0 flex items-center justify-center rounded-full bg-neutral-900/30">
                      <Spinner size="sm" className="border-white border-t-transparent" />
                    </div>
                  )}
                </div>
                <div className="flex flex-col gap-2">
                  <div className="flex gap-2">
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => fileInputRef.current?.click()}
                      disabled={avatarUploading}
                    >
                      <Camera className="h-4 w-4 mr-1" />
                      {avatarUploading ? 'Uploading...' : 'Change Photo'}
                    </Button>
                    {avatarPreview && (
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={handleAvatarRemove}
                        disabled={avatarUploading}
                        className="text-error-500 hover:text-error-600 hover:bg-error-500/10"
                      >
                        <Trash2 className="h-4 w-4 mr-1" /> Remove
                      </Button>
                    )}
                  </div>
                  <p className="text-xs text-neutral-400">JPG, PNG, or WebP. Max 2MB.</p>
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Input label="Full Name" value={userState.name} onChange={e => setUserState(p => ({ ...p, name: e.target.value }))} icon={<User className="h-4 w-4" />} />
                <Input label="Email" value={userState.email} onChange={e => setUserState(p => ({ ...p, email: e.target.value }))} icon={<Mail className="h-4 w-4" />} disabled />
                <Input label="Phone" value={userState.phone} onChange={e => setUserState(p => ({ ...p, phone: e.target.value }))} icon={<Phone className="h-4 w-4" />} />
              </div>
              <Button onClick={handleSave} isLoading={isSaving} disabled={isSaving}><Save className="h-4 w-4 mr-1" /> Save Changes</Button>
            </div>
          )}

          {activeTab === 'business' && (
            <div className="space-y-6">
              <h2 className="text-lg font-semibold text-neutral-900 dark:text-white">Business Information</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Input label="Business Name" value={userState.businessName} onChange={e => setUserState(p => ({ ...p, businessName: e.target.value }))} icon={<Building2 className="h-4 w-4" />} />
                <div>
                  <label className="block text-sm font-medium text-neutral-700 dark:text-neutral-300 mb-1.5">Trade</label>
                  <select value={userState.trade} onChange={e => setUserState(p => ({ ...p, trade: e.target.value }))} className="w-full h-10 px-3 rounded-lg border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-sm text-neutral-900 dark:text-neutral-100">
                    <option value="electrician">Electrician</option>
                    <option value="plumber">Plumber</option>
                    <option value="hvac">HVAC</option>
                    <option value="general">General Contractor</option>
                  </select>
                </div>
                <Input label="Service Area" value={userState.serviceArea} onChange={e => setUserState(p => ({ ...p, serviceArea: e.target.value }))} icon={<MapPin className="h-4 w-4" />} />
              </div>
              <Button onClick={handleSave} isLoading={isSaving} disabled={isSaving}><Save className="h-4 w-4 mr-1" /> Save Changes</Button>
            </div>
          )}

          {activeTab === 'billing' && (
            <div className="space-y-6">
              <h2 className="text-lg font-semibold text-neutral-900 dark:text-white">Billing</h2>
              <Card variant="outlined" className="border-brand-500 bg-brand-500/5">
                <div className="flex items-center justify-between">
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="font-semibold text-neutral-900 dark:text-white">Pro Plan</h3>
                      <Badge className="bg-brand-500 text-white">Current</Badge>
                    </div>
                    <p className="text-sm text-neutral-500 mt-1">$99/month - Everything + Code Lookup, Parts AI</p>
                  </div>
                  <span className="text-2xl font-bold text-brand-500">$99<span className="text-sm font-normal text-neutral-500">/mo</span></span>
                </div>
              </Card>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                {[
                  { name: 'Starter', price: 49, features: 'Estimates, Invoices, Payments' },
                  { name: 'Pro', price: 99, features: 'Everything + Code Lookup, Parts AI' },
                  { name: 'Business', price: 199, features: 'Everything + Client SMS AI, Teams' },
                ].map(plan => (
                  <Card key={plan.name} variant="outlined" className={plan.name === 'Pro' ? 'border-brand-500' : ''}>
                    <h4 className="font-medium text-neutral-900 dark:text-white">{plan.name}</h4>
                    <p className="text-xl font-bold text-neutral-900 dark:text-white mt-1">${plan.price}/mo</p>
                    <p className="text-xs text-neutral-500 mt-2">{plan.features}</p>
                    <Button variant={plan.name === 'Pro' ? 'primary' : 'secondary'} size="sm" className="w-full mt-3">
                      {plan.name === 'Pro' ? 'Current Plan' : 'Downgrade'}
                    </Button>
                  </Card>
                ))}
              </div>
            </div>
          )}

          {activeTab === 'notifications' && (
            <div className="space-y-6">
              <h2 className="text-lg font-semibold text-neutral-900 dark:text-white">Notifications</h2>
              <div className="space-y-4">
                {[
                  { label: 'Email Notifications', desc: 'Receive updates via email', default: true },
                  { label: 'SMS Notifications', desc: 'Get text alerts for payments', default: true },
                  { label: 'Push Notifications', desc: 'Browser push notifications', default: false },
                  { label: 'Marketing Emails', desc: 'Product updates and tips', default: false },
                ].map(item => (
                  <div key={item.label} className="flex items-center justify-between py-3 border-b border-neutral-100 dark:border-neutral-800 last:border-0">
                    <div>
                      <p className="text-sm font-medium text-neutral-900 dark:text-white">{item.label}</p>
                      <p className="text-xs text-neutral-500">{item.desc}</p>
                    </div>
                    <label className="relative inline-flex items-center cursor-pointer">
                      <input type="checkbox" defaultChecked={item.default} className="sr-only peer" />
                      <div className="w-11 h-6 bg-neutral-200 dark:bg-neutral-700 peer-focus:ring-2 peer-focus:ring-brand-500/20 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-brand-500"></div>
                    </label>
                  </div>
                ))}
              </div>
              <Button onClick={handleSave} isLoading={isSaving} disabled={isSaving}><Save className="h-4 w-4 mr-1" /> Save Preferences</Button>
            </div>
          )}

          {activeTab === 'account' && (
            <div className="space-y-6">
              <h2 className="text-lg font-semibold text-neutral-900 dark:text-white">Account</h2>

              <div>
                <h3 className="text-sm font-medium text-neutral-900 dark:text-white mb-2">Change Password</h3>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <Input label="Current Password" type="password" placeholder="Current password" />
                  <Input label="New Password" type="password" placeholder="New password" />
                  <Input label="Confirm Password" type="password" placeholder="Confirm new password" />
                </div>
                <Button variant="secondary" size="sm" className="mt-3" onClick={() => toast.success('Password updated!')}>Update Password</Button>
              </div>

              <div className="border-t border-neutral-200 dark:border-neutral-800 pt-6">
                <h3 className="text-sm font-medium text-neutral-900 dark:text-white mb-2">Export Data</h3>
                <p className="text-xs text-neutral-500 mb-3">Download all your data as a JSON file.</p>
                <Button variant="secondary" size="sm" onClick={() => toast.success('Export started!')}>Export Data</Button>
              </div>

              <div className="border-t-2 border-error-500/30 pt-6">
                <h3 className="text-sm font-medium text-error-600 dark:text-error-400 mb-2">Danger Zone</h3>
                <p className="text-xs text-neutral-500 mb-3">Permanently delete your account and all associated data. This action cannot be undone.</p>
                <Button variant="destructive" size="sm" onClick={() => setShowDeleteModal(true)}>
                  <Trash2 className="h-4 w-4 mr-1" /> Delete Account
                </Button>
              </div>
            </div>
          )}
        </Card>
      </ScrollAnimate>

      <Modal isOpen={showDeleteModal} onClose={() => setShowDeleteModal(false)} title="Delete Account" size="sm">
        <div className="space-y-4">
          <p className="text-sm text-neutral-600 dark:text-neutral-400">
            Are you sure you want to delete your account? This will permanently remove all your data including jobs, invoices, and quotes.
          </p>
          <div className="flex gap-2 justify-end">
            <Button variant="secondary" onClick={() => setShowDeleteModal(false)}>Cancel</Button>
            <Button variant="destructive" onClick={() => { setShowDeleteModal(false); toast.success('Account deleted'); }}>
              <Trash2 className="h-4 w-4 mr-1" /> Delete Forever
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
