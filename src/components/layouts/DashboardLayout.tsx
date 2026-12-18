"use client";

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { usePathname, useRouter } from 'next/navigation';
import { useAuthContext } from '@/context/AuthContext';
import { cn } from '@/lib/utils';
import { ProfileDropdown } from '@/components/profile/ProfileDropdown';
import { SearchModal } from '@/components/layouts/SearchModal';
import { PaymentSetupBanner } from '@/components/billing/PaymentSetupBanner';
import { PaymentStatus } from '@/types/payments';
import {
  Layers,
  FileText,
  BarChart3,
  Activity,
  MapIcon,
  Briefcase,
  Search,
  Bell,
  Menu,
  X,
  Shield,
  MessageSquare,
  Store
} from "lucide-react";
import { isMelonPlatformUser } from '@/lib/melon-admin';
import { useIssueCounts } from '@/hooks/useJobIssues';

// Pay-as-you-go trial accounts get survey reports only; the rest of the
// platform is for organizations Melon onboards.
const TRIAL_ALLOWED_PREFIXES = ['/reports', '/upgrade', '/preferences'];

const isTrialAllowedPath = (path: string) =>
  TRIAL_ALLOWED_PREFIXES.some((prefix) => path === prefix || path.startsWith(`${prefix}/`));

const isWithin = (path: string, prefix: string) =>
  path === prefix || path.startsWith(`${prefix}/`);

// Header title per section; nested pages (e.g. /kyc/123) keep their section's name
const PAGE_TITLES: Array<[string, string]> = [
  ['/overview', 'Program Impact Dashboard'],
  ['/portfolio', 'Portfolio'],
  ['/kyc', 'KYC Management'],
  ['/messages', 'Messages'],
  ['/impact-metrics', 'Impact Metrics'],
  ['/reports', 'Reports (Surveys)'],
  ['/visualizations', 'Visualizations'],
  ['/dashboards', 'Dashboards'],
  ['/map-view', 'Map View'],
  ['/seller-visits', 'Seller visits'],
  ['/profile', 'Profile'],
  ['/settings', 'Settings'],
  ['/usage', 'Usage'],
  ['/help', 'Help & Support'],
  ['/upgrade', 'Upgrade'],
  ['/preferences', 'Trial Preferences'],
];

const titleFor = (path: string) =>
  PAGE_TITLES.find(([prefix]) => isWithin(path, prefix))?.[1] ?? '';

interface NavItem {
  name: string;
  href: string;
  icon: React.ReactNode;
  disabled?: boolean;
  comingSoon?: boolean;
  requiresUpgrade?: boolean;
  badge?: { count: number; tone: 'action' | 'info'; label: string };
}

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, trialUser, organization, getInitials, getFullName, isLoading, isTrial, isOrg } = useAuthContext();

  // Route guard: signed-out visitors go to sign-in; trial accounts stay in Reports
  const redirectTo = isLoading
    ? null
    : !isOrg && !isTrial
      ? '/login'
      : isTrial && !isTrialAllowedPath(pathname)
        ? '/reports'
        : null;

  useEffect(() => {
    if (redirectTo) router.replace(redirectTo);
  }, [redirectTo, router]);
  // Red = open issues waiting on the user; grey = unread updates on issues
  // that are already fixed or closed (worth a look, nothing to do).
  const { open: openIssues, unreadClosed } = useIssueCounts({ skip: isTrial });
  const issueBadge =
    openIssues > 0
      ? { count: openIssues, tone: 'action' as const, label: `${openIssues} waiting on you` }
      : unreadClosed > 0
        ? { count: unreadClosed, tone: 'info' as const, label: `${unreadClosed} updates on closed issues` }
        : undefined;
  const messagesHref = issueBadge?.tone === 'info' ? '/messages?status=all' : '/messages';
  const [sidebarOpen, setSidebarOpen] = useState(false);

  // Close the phone menu whenever the page changes (incl. back/forward)
  const [menuPath, setMenuPath] = useState(pathname);
  if (menuPath !== pathname) {
    setMenuPath(pathname);
    setSidebarOpen(false);
  }

  // While the phone menu is open: Escape closes it and the page behind can't scroll
  useEffect(() => {
    if (!sidebarOpen) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setSidebarOpen(false);
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    document.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener('keydown', onKey);
    };
  }, [sidebarOpen]);

  const isMapView = pathname === '/map-view';

  // Dynamic page title based on white-label brand name
  useEffect(() => {
    if (organization?.isWhiteLabel && organization?.brandName) {
      document.title = `${organization.brandName} - Impact Platform`;
    } else {
      document.title = 'Melon Impact Platform';
    }
  }, [organization]);

  const fullNavigation: NavItem[] = [
    {
      name: 'Overview',
      href: '/overview',
      icon: <Layers className="h-5 w-5" />,
    },
    {
      name: 'Portfolio',
      href: '/portfolio',
      icon: <Briefcase className="h-5 w-5" />,
    },
    {
      name: 'KYC',
      href: '/kyc',
      icon: <Shield className="h-5 w-5" />,
    },
    {
      name: 'Messages',
      href: messagesHref,
      icon: <MessageSquare className="h-5 w-5" />,
      badge: issueBadge,
    },
    {
      name: 'Impact Metrics',
      href: '/impact-metrics',
      icon: <Activity className="h-5 w-5" />,
    },
    {
      name: 'Reports (Surveys)',
      href: '/reports',
      icon: <FileText className="h-5 w-5" />,
    },
    {
      name: 'Visualizations',
      href: '/visualizations',
      icon: <BarChart3 className="h-5 w-5" />,
    },
    {
      name: 'Map View',
      href: '/map-view',
      icon: <MapIcon className="h-5 w-5" />,
    },
    // Melon staff only: marketplace retailers waiting for a field visit
    ...(isMelonPlatformUser(user, organization)
      ? [{ name: 'Seller visits', href: '/seller-visits', icon: <Store className="h-5 w-5" /> }]
      : []),
  ];

  // For trial users, disable everything except Reports (Surveys)
  const navigation = fullNavigation.map((item) => {
    if (isTrial && item.name !== 'Reports (Surveys)') {
      return {
        ...item,
        disabled: true,
        requiresUpgrade: true,
      };
    }
    return item;
  });

  const SidebarLogo = () => {
    if (organization?.isWhiteLabel && organization?.logoUrl) {
      return (
        <div className="flex items-center gap-2 h-8">
          <img
            src={organization.logoUrl}
            alt={organization.brandName || organization.name}
            className="max-h-8 max-w-[160px] object-contain"
          />
        </div>
      );
    }
    return (
      <Image
        src="/images/melon-logo.svg"
        alt="Melon"
        width={120}
        height={32}
        priority
      />
    );
  };

  // Never flash a page the visitor isn't allowed to see
  if (isLoading || redirectTo) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-[var(--color-primary)]"></div>
      </div>
    );
  }

  const UserProfile = ({ isMobile = false }) => {
    const displayName = isTrial
      ? trialUser?.email?.split('@')[0] || 'Trial User'
      : getFullName();

    const displayEmail = isTrial
      ? trialUser?.email || 'trial@example.com'
      : user?.email || 'User';

    const initials = isTrial
      ? (trialUser?.email?.charAt(0) || 'T').toUpperCase()
      : getInitials();

    return (
      <div className="flex items-center w-full">
        <div className="flex-shrink-0">
          <div className="bg-[var(--color-primary)] text-white rounded-full h-10 w-10 flex items-center justify-center animate-fade-in" style={{ backgroundColor: 'var(--color-primary)' }}>
            <span className="text-sm font-medium">{initials}</span>
          </div>
        </div>
        <div className={cn("ml-3", isMobile ? "flex-1" : "flex-grow")}>
          <div className="flex items-center gap-2">
            <p className={cn("font-medium text-gray-700", isMobile ? "text-base" : "text-sm")}>
              {displayName}
            </p>
            {isTrial && (
              <span className="px-1.5 py-0.5 text-[10px] font-medium bg-blue-100 text-blue-700 rounded-full">
                Trial
              </span>
            )}
          </div>
          <p className={cn("text-gray-500", isMobile ? "text-sm" : "text-xs")}>
            {displayEmail}
          </p>
        </div>
      </div>
    );
  };

  const NavigationItem = ({ item, isMobile = false }: { item: NavItem; isMobile?: boolean }) => {
    const isActive = isWithin(pathname, item.href.split('?')[0]);
    const baseClasses = cn(
      'group flex items-center px-4 py-3 rounded-lg transition-colors relative',
      isMobile ? 'text-base font-medium' : 'text-sm font-medium'
    );

    if (item.requiresUpgrade) {
      return (
        <Link
          href="/upgrade"
          title="Available to organizations on the full Melon platform"
          className={cn(baseClasses, 'text-gray-400 hover:bg-gray-50 hover:text-gray-600')}
        >
          <span className="mr-3 flex-shrink-0 text-gray-300">{item.icon}</span>
          <span className="flex-1 flex items-center justify-between">
            <span>{item.name}</span>
            <span className="px-1.5 py-0.5 text-[10px] font-medium bg-blue-50 border border-blue-200 text-blue-600 rounded-full whitespace-nowrap ml-2">
              Full platform
            </span>
          </span>
        </Link>
      );
    }

    if (item.disabled) {
      return (
        <div
          className={cn(
            baseClasses,
            'text-gray-400 cursor-not-allowed opacity-60'
          )}
        >
          <span className="mr-3 flex-shrink-0 text-gray-300">
            {item.icon}
          </span>
          <span className="flex-1 flex items-center justify-between">
            <span className="flex items-center">
              {item.name}
              {item.comingSoon && (
                <span className="ml-2 px-1.5 py-0.5 text-[10px] font-medium bg-gray-100 text-gray-600 rounded-full whitespace-nowrap">
                  Coming Soon
                </span>
              )}
            </span>
            {item.requiresUpgrade && (
              <span className="px-1.5 py-0.5 text-[10px] font-medium bg-blue-50 border border-blue-200 text-blue-600 rounded-full whitespace-nowrap ml-2">
                Upgrade
              </span>
            )}
          </span>
        </div>
      );
    }

    return (
      <Link
        href={item.href}
        className={cn(
          baseClasses,
          isActive
            ? 'bg-[var(--color-primary-light)] text-[var(--color-primary)] font-bold'
            : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900'
        )}
        aria-current={isActive ? 'page' : undefined}
        onClick={() => isMobile && setSidebarOpen(false)}
      >
        <span
          className={cn(
            isActive
              ? 'text-[var(--color-primary)] font-bold'
              : 'text-gray-400 group-hover:text-gray-500',
            'mr-3 flex-shrink-0'
          )}
        >
          {item.icon}
        </span>
        <span>{item.name}</span>
        {item.badge && (
          <span
            className={cn(
              'ml-auto min-w-[20px] h-5 px-1.5 rounded-full text-[11px] font-semibold flex items-center justify-center',
              item.badge.tone === 'action' ? 'bg-red-500 text-white' : 'bg-gray-200 text-gray-700'
            )}
            aria-label={item.badge.label}
            title={item.badge.label}
          >
            {item.badge.count > 99 ? '99+' : item.badge.count}
          </span>
        )}
      </Link>
    );
  };
  
  const openSearch = () =>
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'k', metaKey: true }));

  return (
    <div className="h-dvh flex overflow-hidden bg-gray-50 dark:bg-background">
      {/* Phone / tablet menu */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-40 flex lg:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="Main menu"
        >
          <div
            className="fixed inset-0 bg-gray-900/60 dark:bg-black/70"
            onClick={() => setSidebarOpen(false)}
            aria-hidden="true"
          />

          <div className="relative flex-1 flex flex-col max-w-[18rem] w-full bg-surface shadow-xl">
            <div className="flex items-center justify-between h-16 px-4 border-b border-gray-200 flex-shrink-0">
              <SidebarLogo />
              <button
                type="button"
                className="h-10 w-10 inline-flex items-center justify-center rounded-lg text-gray-500 hover:bg-gray-100 hover:text-gray-900"
                onClick={() => setSidebarOpen(false)}
              >
                <span className="sr-only">Close menu</span>
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>

            <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
              {navigation.map((item) => (
                <NavigationItem key={item.name} item={item} isMobile={true} />
              ))}
            </nav>

            <div className="flex-shrink-0 flex border-t border-gray-200 p-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
              <UserProfile isMobile={true} />
            </div>
          </div>
        </div>
      )}

      {/* Desktop sidebar */}
      <div className="hidden lg:flex lg:flex-shrink-0">
        <div className="flex flex-col w-64">
          <div className="flex flex-col h-0 flex-1 border-r border-gray-200 bg-surface">
            <div className="flex-1 flex flex-col pt-6 pb-4 overflow-y-auto">
              <div className="flex items-center flex-shrink-0 px-6 mb-4">
                <SidebarLogo />
              </div>
              <nav className="mt-4 flex-1 px-4 space-y-1">
                {navigation.map((item) => (
                  <NavigationItem key={item.name} item={item} />
                ))}
              </nav>
            </div>
            <div className="flex-shrink-0 flex border-t border-gray-200 p-4">
              <div className="flex-shrink-0 w-full min-w-0">
                <UserProfile />
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Main content */}
      <div className="flex flex-col w-0 flex-1 overflow-hidden">
        <header className="bg-surface border-b border-gray-200 flex-shrink-0">
          <div className="px-2 sm:px-6 lg:px-8 flex items-center justify-between gap-2 h-14 sm:h-16">
            <div className="flex-1 flex items-center min-w-0">
              <button
                type="button"
                className="lg:hidden h-11 w-11 -ml-1 mr-1 flex-shrink-0 inline-flex items-center justify-center rounded-lg text-gray-500 hover:bg-gray-100 hover:text-gray-900"
                onClick={() => setSidebarOpen(true)}
                aria-expanded={sidebarOpen}
              >
                <span className="sr-only">Open menu</span>
                <Menu className="h-6 w-6" aria-hidden="true" />
              </button>
              <h1 className="text-base sm:text-[20px] font-medium text-gray-900 truncate">
                {titleFor(pathname)}
              </h1>
            </div>

            <div className="flex items-center gap-1 sm:gap-3 flex-shrink-0">
              {/* Full search field from tablet up; icon button on phones */}
              <button
                type="button"
                onClick={openSearch}
                className="hidden md:flex relative w-56 lg:w-64 items-center pl-10 pr-14 py-2 border text-gray-400 border-gray-300 rounded-lg bg-surface text-left text-sm cursor-pointer hover:border-gray-400 transition-colors"
              >
                <Search className="absolute left-3 h-5 w-5 text-gray-400" aria-hidden="true" />
                Search...
                <kbd className="absolute right-3 inline-flex items-center gap-0.5 px-1.5 py-0.5 text-[10px] font-medium text-gray-400 bg-gray-100 border border-gray-200 rounded">
                  ⌘K
                </kbd>
              </button>
              <button
                type="button"
                onClick={openSearch}
                className="md:hidden h-11 w-11 inline-flex items-center justify-center rounded-lg text-gray-500 hover:bg-gray-100 hover:text-gray-900"
              >
                <span className="sr-only">Search</span>
                <Search className="h-5 w-5" aria-hidden="true" />
              </button>
              <SearchModal />

              <Link
                href={messagesHref}
                title={issueBadge?.label ?? 'Messages'}
                className="relative h-11 w-11 inline-flex items-center justify-center rounded-lg text-gray-500 hover:bg-gray-100 hover:text-gray-900"
              >
                <span className="sr-only">{issueBadge ? `Messages: ${issueBadge.label}` : 'Messages'}</span>
                <Bell className="h-5 w-5 sm:h-6 sm:w-6" aria-hidden="true" />
                {issueBadge && (
                  <span
                    className={cn(
                      'absolute top-2 right-2 block h-2 w-2 rounded-full ring-2 ring-surface',
                      issueBadge.tone === 'action' ? 'bg-red-500' : 'bg-gray-400'
                    )}
                  ></span>
                )}
              </Link>

              <div className="pl-1">
                <ProfileDropdown />
              </div>
            </div>
          </div>
        </header>

        {isTrial && (
          <div className="bg-blue-50 border-b border-blue-200 px-4 py-2.5 shrink-0">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1 sm:gap-4 max-w-7xl mx-auto sm:px-2 lg:px-4">
              <p className="text-sm text-blue-800">
                <strong>Trial Account:</strong> Upgrade to unlock Portfolio, KYC, Impact Metrics, and more.
              </p>
              <Link href="/upgrade" className="text-sm font-medium text-blue-600 hover:text-blue-800 underline whitespace-nowrap">
                Upgrade Now &rarr;
              </Link>
            </div>
          </div>
        )}

        <main className={cn(
          "flex-1 relative z-0 focus:outline-none",
          isMapView ? "overflow-hidden" : "overflow-y-auto overscroll-contain"
        )}>
          {isMapView ? (
            <div className="h-full overflow-hidden">
              {children}
            </div>
          ) : (
            <div className="py-4 sm:py-6 pb-[max(1rem,env(safe-area-inset-bottom))]">
              <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8">
                {/* Temporarily disabled - focus on melon-landing trials for now */}
                {/* {organization?.paymentStatus === PaymentStatus.SETUP_REQUIRED && (
                  <PaymentSetupBanner />
                )} */}
                {children}
              </div>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
