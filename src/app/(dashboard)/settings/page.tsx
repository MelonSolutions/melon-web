"use client";
import { useState, useEffect, useMemo } from 'react';
import {
  Bell,
  Shield,
  Palette,
  Database,
  Save,
  Building2,
  Paintbrush
} from 'lucide-react';
import { useRouter, useSearchParams } from 'next/navigation';
import { ThemeToggle } from '@/components/ui/ThemeToggle';
import { NotificationsPanel } from '@/components/settings/NotificationsPanel';
import { SecurityPanel } from '@/components/settings/SecurityPanel';
import { useAuthContext } from '@/context/AuthContext';
import { apiClient } from '@/lib/api/auth';
import { useToast } from '@/components/ui/Toast';
import dynamic from 'next/dynamic';
import IntegrationsSettingsPage from './integrations/page';

// Dynamically import PlatformAdministration to avoid SSR issues
const PlatformAdministration = dynamic(
  () => import('@/components/admin/PlatformAdministration'),
  { ssr: false }
);

export default function SettingsPage() {
  const { user, refreshUser, organization, refreshOrganization, isMelonAdmin, isTrial } = useAuthContext();
  const { addToast } = useToast();
  // The tab lives in the URL (?tab=privacy) so the account menu can link straight to it
  const searchParams = useSearchParams();
  const router = useRouter();
  const activeTab = searchParams.get('tab') || 'notifications';
  const setActiveTab = (tab: string) => router.replace(`/settings?tab=${tab}`, { scroll: false });
  const [loading, setLoading] = useState(false);
  const [showApiKey, setShowApiKey] = useState(false);

  // Branding Form State
  const [brandingForm, setBrandingForm] = useState({
    brandName: '',
    brandColor: '#5B94E5',
    logoUrl: '',
  });

  // Sync branding form with organization details
  useEffect(() => {
    if (organization) {
      setBrandingForm({
        brandName: organization.brandName || organization.name || '',
        brandColor: organization.brandColor || '#5B94E5',
        logoUrl: organization.logoUrl || '',
      });
    }
  }, [organization]);

  // Check if user is from Melon organization (platform admin)
  const isAdmin = useMemo(() => isMelonAdmin(), [isMelonAdmin]);

  const settingsTabs = useMemo(() => {
    const baseTabs: Array<{ id: string; label: string; icon: typeof Bell; requiresUpgrade?: boolean }> = [
      { id: 'notifications', label: 'Notifications', icon: Bell },
      { id: 'privacy', label: 'Privacy & Security', icon: Shield },
      { id: 'appearance', label: 'Appearance', icon: Palette },
      { id: 'branding', label: 'Branding', icon: Paintbrush, requiresUpgrade: !organization?.isWhiteLabel && !isAdmin },
      { id: 'integrations', label: 'Integrations', icon: Database, requiresUpgrade: isTrial },
    ];

    // Add admin tab only for Melon organization users
    if (isAdmin) {
      baseTabs.push({
        id: 'admin',
        label: 'Platform Administration',
        icon: Building2
      });
    }

    return baseTabs;
  }, [isAdmin, organization?.isWhiteLabel, isTrial]);

  const handleSave = async () => {
    setLoading(true);
    try {
      await apiClient.updateBranding(brandingForm);
      await refreshOrganization();

      addToast({
        type: 'success',
        title: 'Branding saved',
        message: 'Your branding has been updated.'
      });
    } catch (error: any) {
      console.error('Error saving settings:', error);
      addToast({
        type: 'error',
        title: 'Save failed',
        message: error.message || 'An error occurred while saving your settings.'
      });
    } finally {
      setLoading(false);
    }
  };

  const renderAppearance = () => (
    <div className="space-y-3 max-w-md">
      <h3 className="text-base font-semibold text-gray-900">Theme</h3>
      <p className="text-sm text-gray-500">
        Choose how the dashboard looks on this device. &ldquo;Device&rdquo; follows your phone or computer&apos;s
        light/dark setting.
      </p>
      <ThemeToggle />
    </div>
  );

  const renderUpgradeCTA = (title: string, description: string, isWhiteLabelLock = false) => (
    <div className="flex flex-col items-center justify-center py-16 px-4 text-center">
      <div className="w-16 h-16 bg-blue-50 rounded-full flex items-center justify-center mb-6">
        <Shield className="w-8 h-8 text-blue-500" />
      </div>
      <h3 className="text-xl font-semibold text-gray-900 mb-2">
        {isWhiteLabelLock ? 'White-Label Branding is locked' : `${title} is locked for Trial Accounts`}
      </h3>
      <p className="text-gray-500 max-w-md mb-8">
        {isWhiteLabelLock
          ? "White-label branding is an Enterprise-level feature. Customize the application logo, branding color scheme, and title to align completely with your organization's brand identity."
          : description}
      </p>
      <button 
        onClick={() => window.location.href = 'mailto:admin@melon.ng'}
        className="px-6 py-3 bg-blue-600 text-white font-medium rounded-lg hover:bg-blue-700 transition-colors"
      >
        Contact Support to Upgrade
      </button>
    </div>
  );

  const renderBranding = () => {
    return (
      <div className="space-y-8">
        <div>
          <h3 className="text-lg font-medium text-gray-900 mb-2">White-Label Branding</h3>
          <p className="text-sm text-gray-500 mb-6">
            Customize the look and feel of the platform and report PDFs to match your organization's brand identity.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Inputs Form */}
          <div className="space-y-6">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Brand Name
              </label>
              <input
                type="text"
                value={brandingForm.brandName}
                onChange={(e) => setBrandingForm(prev => ({ ...prev, brandName: e.target.value }))}
                placeholder="Enter display name"
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[var(--color-primary)] focus:border-transparent outline-none transition-all"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Brand Color (Primary accent)
              </label>
              <div className="flex gap-3">
                <input
                  type="color"
                  value={brandingForm.brandColor}
                  onChange={(e) => setBrandingForm(prev => ({ ...prev, brandColor: e.target.value }))}
                  className="w-10 h-10 border border-gray-300 rounded-lg cursor-pointer p-0 bg-transparent flex-shrink-0"
                />
                <input
                  type="text"
                  value={brandingForm.brandColor}
                  onChange={(e) => {
                    const val = e.target.value;
                    if (val.startsWith('#') || val.length === 0) {
                      setBrandingForm(prev => ({ ...prev, brandColor: val }));
                    } else {
                      setBrandingForm(prev => ({ ...prev, brandColor: `#${val}` }));
                    }
                  }}
                  placeholder="#5B94E5"
                  maxLength={7}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[var(--color-primary)] focus:border-transparent outline-none transition-all text-sm uppercase"
                />
              </div>
              <p className="text-xs text-gray-400 mt-1">This color is used for active state headers, sidebar icons, and buttons.</p>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Logo URL (Horizontal orientation)
              </label>
              <input
                type="text"
                value={brandingForm.logoUrl}
                onChange={(e) => setBrandingForm(prev => ({ ...prev, logoUrl: e.target.value }))}
                placeholder="https://example.com/logo.png"
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[var(--color-primary)] focus:border-transparent outline-none transition-all"
              />
              <p className="text-xs text-gray-400 mt-1">URL of a PNG or SVG logo. Recommended dimensions: ~240x60px.</p>
            </div>
          </div>

          {/* Live Preview Card */}
          <div className="bg-gray-50 border border-gray-200 rounded-xl p-6 flex flex-col justify-between">
            <div>
              <h4 className="text-xs font-bold text-gray-500 uppercase tracking-widest mb-4">Branding Live Preview</h4>
              
              {/* Preview Box mimicking part of layout */}
              <div className="bg-surface rounded-lg border border-gray-200 shadow-sm overflow-hidden flex flex-col h-48">
                {/* Header preview */}
                <div className="bg-surface border-b border-gray-100 px-4 py-3 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    {brandingForm.logoUrl ? (
                      <img 
                        src={brandingForm.logoUrl} 
                        alt="Logo preview" 
                        onError={(e) => {
                          e.currentTarget.style.display = 'none';
                        }}
                        className="max-h-5 object-contain"
                      />
                    ) : (
                      <span className="text-sm font-bold" style={{ color: brandingForm.brandColor }}>
                        {brandingForm.brandName || 'melon'}
                      </span>
                    )}
                  </div>
                  <div className="w-6 h-6 rounded-full" style={{ backgroundColor: brandingForm.brandColor }}></div>
                </div>
                
                {/* Content area preview */}
                <div className="p-4 flex-1 flex gap-3 bg-gray-50/30">
                  <div className="w-20 border-r border-gray-100 flex flex-col gap-1.5 pr-2">
                    <div className="h-5 rounded px-2 py-0.5 text-[8px] font-medium flex items-center gap-1.5" style={{ backgroundColor: `${brandingForm.brandColor}1A`, color: brandingForm.brandColor }}>
                      <div className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: brandingForm.brandColor }}></div>
                      Overview
                    </div>
                    <div className="h-5 rounded px-2 py-0.5 text-[8px] text-gray-400 flex items-center">
                      KYC
                    </div>
                  </div>
                  <div className="flex-1 flex flex-col gap-2">
                    <div className="h-6 rounded-md w-1/3 flex items-center justify-center text-[8px] font-bold text-white shadow-sm" style={{ backgroundColor: brandingForm.brandColor }}>
                      Button
                    </div>
                    <div className="h-10 border border-dashed border-gray-200 rounded flex items-center justify-center text-[8px] text-gray-400">
                      Dashboard Panel
                    </div>
                  </div>
                </div>
              </div>
            </div>
            
            <div className="text-xs text-gray-500 mt-4 leading-normal">
              Note: Changes here will take effect immediately for all members of your organization on save. Generated PDF reports will also be updated automatically.
            </div>
          </div>
        </div>
      </div>
    );
  };

  const renderContent = () => {
    switch (activeTab) {
      case 'notifications':
        return <NotificationsPanel />;
      case 'privacy':
        return <SecurityPanel />;
      case 'appearance':
        return renderAppearance();
      case 'branding':
        if (!organization?.isWhiteLabel && !isAdmin) return renderUpgradeCTA('White-Label Branding', '', true);
        return renderBranding();
      case 'integrations':
        if (isTrial) return renderUpgradeCTA('API & Integrations', 'Connect Melon with your existing tools, automate workflows, and access our robust API.');
        return <IntegrationsSettingsPage />;
      case 'admin':
        return <PlatformAdministration />;
      default:
        return <NotificationsPanel />;
    }
  };

  const activeLabel = settingsTabs.find(tab => tab.id === activeTab)?.label;

  return (
    <div className="max-w-6xl mx-auto">
      <div className="flex flex-col lg:flex-row gap-4 lg:gap-6">
        {/* Tabs: a scrolling strip on phones/tablets, a side list on desktop */}
        <div className="lg:w-64 lg:flex-shrink-0">
          <div className="lg:bg-surface lg:rounded-lg lg:border lg:border-gray-200 lg:p-4">
            <h2 className="hidden lg:block text-lg font-medium text-gray-900 mb-4">Settings</h2>
            <nav
              aria-label="Settings sections"
              className="flex lg:flex-col gap-2 lg:gap-1 overflow-x-auto scrollbar-none -mx-3 px-3 lg:mx-0 lg:px-0"
            >
              {settingsTabs.map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  aria-current={activeTab === tab.id ? 'page' : undefined}
                  className={`flex-shrink-0 lg:w-full flex items-center justify-between gap-2 px-3 py-2 text-sm rounded-full lg:rounded-lg border lg:border-0 whitespace-nowrap transition-colors cursor-pointer ${activeTab === tab.id
                    ? 'bg-blue-50 text-primary font-medium border-primary/30'
                    : 'text-gray-700 hover:bg-gray-50 border-gray-200 bg-surface lg:bg-transparent'
                    }`}
                >
                  <span className="flex items-center gap-2 lg:gap-3">
                    <tab.icon className="w-4 h-4" aria-hidden="true" />
                    {tab.label}
                  </span>
                  {tab.requiresUpgrade && (
                    <Shield className="w-3.5 h-3.5 text-gray-400" aria-label="Locked" />
                  )}
                </button>
              ))}
            </nav>
          </div>
        </div>

        {/* Main Content */}
        <div className="flex-1 min-w-0">
          <div className="bg-surface rounded-lg border border-gray-200">
            <div className="px-4 sm:px-6 py-4 border-b border-gray-200">
              <div className="flex items-center justify-between gap-3">
                <h2 className="text-lg font-medium text-gray-900">{activeLabel}</h2>
                {/* Only Branding has a form to save; the other sections act immediately */}
                {activeTab === 'branding' && (organization?.isWhiteLabel || isAdmin) && (
                  <button
                    onClick={handleSave}
                    disabled={loading}
                    className="inline-flex items-center gap-2 px-4 py-2 bg-primary text-white text-sm font-medium rounded-lg hover:bg-primary-hover transition-colors disabled:opacity-50 cursor-pointer"
                  >
                    {loading ? (
                      <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                    ) : (
                      <Save className="w-4 h-4" />
                    )}
                    Save
                  </button>
                )}
              </div>
            </div>

            <div className="p-4 sm:p-6">
              {renderContent()}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
