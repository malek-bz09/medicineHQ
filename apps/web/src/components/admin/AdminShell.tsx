'use client';

import React, { useEffect, useRef, useState } from 'react';
import { useLocale } from 'next-intl';
import { Link, useNavigate } from '@/i18n/navigation';
import {
  CaretDownIcon,
  DotsThreeIcon,
  GearSixIcon,
  GraduationCapIcon,
  SignOutIcon,
} from '@phosphor-icons/react';
import { Avatar, MedHQLogo, StickyFilterHeader } from '@/components/ui';
import { LanguageSwitch } from '@/components/layout/LanguageSwitch';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/shadcn/dropdown-menu';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/shadcn/popover';
import { useAuth } from '@/hooks/useAuth';
import { AdminSidebar } from './AdminSidebar';
import type { AdminNavItem, AdminSection } from './adminTypes';

export interface AdminShellProps {
  activeSection: AdminSection;
  navItems: AdminNavItem[];
  badges?: Partial<Record<AdminSection, number>>;
  sectionTitle?: string;
  sectionSubtitle?: string;
  headerAction?: React.ReactNode;
  filterBar?: React.ReactNode;
  stickyHeader?: boolean;
  children: React.ReactNode;
}

const MOBILE_PRIMARY_SECTION_IDS: AdminSection[] = [
  'overview',
  'creators',
  'students',
  'courses',
];

export const AdminShell: React.FC<AdminShellProps> = ({
  activeSection,
  navItems,
  badges = {},
  sectionTitle,
  sectionSubtitle,
  headerAction,
  filterBar,
  stickyHeader,
  children,
}) => {
  const { user, signOut } = useAuth();
  const [isSidebarExpanded, setIsSidebarExpanded] = useState(false);
  const [scrollDetected, setIsScrolled] = useState(false);
  const [moreMenuOpen, setMoreMenuOpen] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  const navigate = useNavigate();
  const locale = useLocale();
  const isAr = locale === 'ar';
  const hasHeaderBlock = Boolean(sectionTitle || sectionSubtitle || headerAction || filterBar);
  const shouldStickHeader = stickyHeader ?? Boolean(filterBar);
  const isScrolled = shouldStickHeader && scrollDetected;

  useEffect(() => {
    if (!shouldStickHeader) {
      return;
    }

    const scrollEl = scrollRef.current;
    const checkScroll = () => {
      const panelScrollTop = scrollEl?.scrollTop ?? 0;
      const windowScrollTop =
        window.scrollY || document.documentElement.scrollTop || 0;
      setIsScrolled(panelScrollTop > 8 || windowScrollTop > 8);
    };

    checkScroll();
    scrollEl?.addEventListener('scroll', checkScroll, { passive: true });
    window.addEventListener('scroll', checkScroll, { passive: true });
    window.addEventListener('resize', checkScroll, { passive: true });

    return () => {
      scrollEl?.removeEventListener('scroll', checkScroll);
      window.removeEventListener('scroll', checkScroll);
      window.removeEventListener('resize', checkScroll);
    };
  }, [activeSection, shouldStickHeader]);

  const fullName = user ? `${user.firstName} ${user.lastName}` : 'Administrateur MedHQ';
  const roleLabel =
    user?.role === 'super_admin'
      ? isAr
        ? 'مشرف عام · MedHQ'
        : 'Super administrateur · MedHQ'
      : isAr
        ? 'مشرف · MedHQ'
        : 'Administrateur · MedHQ';

  const handleSignOut = async () => {
    await signOut();
    navigate('/', { replace: true });
  };

  const primaryMobileItems = navItems.filter((item) =>
    MOBILE_PRIMARY_SECTION_IDS.includes(item.id)
  );
  const primaryDisplayItems =
    primaryMobileItems.length > 0 ? primaryMobileItems : navItems.slice(0, 4);
  const primaryDisplayIds = new Set(primaryDisplayItems.map((i) => i.id));
  const overflowMobileItems = navItems.filter((item) => !primaryDisplayIds.has(item.id));
  const isOverflowSectionActive = overflowMobileItems.some(
    (item) => item.id === activeSection
  );

  const renderAvatarMenu = (compact = false) => (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          aria-label={isAr ? 'قائمة حساب الإدارة' : 'Menu compte administration'}
          className="inline-flex items-center gap-1.5 py-1 hover:opacity-85 transition-opacity cursor-pointer focus-visible:outline-none"
        >
          <Avatar name={fullName} src={user?.avatarUrl} size="sm" />
          {!compact && (
            <>
              <span className="hidden xl:inline text-xs font-semibold text-ink-primary max-w-[130px] truncate">
                {fullName}
              </span>
              <CaretDownIcon
                className="h-4 w-4 text-ink-muted hidden sm:block"
                aria-hidden="true"
              />
            </>
          )}
        </button>
      </DropdownMenuTrigger>

      <DropdownMenuContent align="end" className="w-60">
        <DropdownMenuLabel className="font-normal">
          <div className="flex flex-col space-y-0.5">
            <p className="text-sm font-bold text-ink-primary truncate">{fullName}</p>
            <p className="text-xs text-ink-muted truncate">{roleLabel}</p>
          </div>
        </DropdownMenuLabel>

        <DropdownMenuSeparator />

        <DropdownMenuItem onSelect={() => navigate('/learn')}>
          <GraduationCapIcon className="h-4 w-4 text-brand-azure" />
          <span>{isAr ? 'واجهة الطالب' : 'Ouvrir la vue étudiant'}</span>
        </DropdownMenuItem>

        <DropdownMenuItem onSelect={() => navigate('/account')}>
          <GearSixIcon className="h-4 w-4 text-brand-azure" />
          <span>{isAr ? 'الإعدادات' : 'Paramètres'}</span>
        </DropdownMenuItem>

        <DropdownMenuSeparator />

        <DropdownMenuItem onSelect={() => void handleSignOut()}>
          <SignOutIcon className="h-4 w-4 text-ink-muted" />
          <span>{isAr ? 'تسجيل الخروج' : 'Déconnexion'}</span>
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );

  return (
    <div
      dir={isAr ? 'rtl' : 'ltr'}
      className="student-shell min-h-screen flex flex-col bg-surface-canvas overflow-x-clip"
    >
      {/* Desktop & Tablet Fixed Hover-Expandable Sidebar — exact match to TeacherSidebar */}
      <AdminSidebar
        activeSection={activeSection}
        navItems={navItems}
        badges={badges}
        onExpandedChange={setIsSidebarExpanded}
        onSignOut={handleSignOut}
      />

      {/* Mobile Compact Top Strip (Logo + Language + Avatar) */}
      <div className="md:hidden w-full pt-[var(--space-3)] pb-[var(--space-1)] px-[var(--space-4)] flex items-center justify-between gap-3">
        <Link
          to="/admin"
          aria-label="MedHQ · Administration"
          className="inline-flex items-center shrink-0"
        >
          <MedHQLogo size="sm" />
        </Link>
        <div className="flex items-center gap-2 shrink-0">
          <LanguageSwitch />
          {renderAvatarMenu(true)}
        </div>
      </div>

      {/* Main Content Area — Floating rounded panel identical to CreatorShell */}
      <main
        className={[
          'flex-1 min-w-0 pt-[var(--space-2)] pb-24 md:fixed md:top-[var(--space-3)] md:bottom-[var(--space-3)] md:flex md:overflow-hidden md:p-0 md:transition-[left,right] md:duration-250 md:ease-out motion-reduce:transition-none',
          isAr
            ? isSidebarExpanded
              ? 'md:left-[var(--space-3)] md:right-[260px]'
              : 'md:left-[var(--space-3)] md:right-[88px]'
            : isSidebarExpanded
              ? 'md:left-[260px] md:right-[var(--space-3)]'
              : 'md:left-[88px] md:right-[var(--space-3)]',
        ].join(' ')}
      >
        <div className="md:relative md:flex md:h-full md:w-full md:min-w-0 md:flex-col md:overflow-hidden md:rounded-[var(--radius-xl)] md:shadow-[var(--shadow-soft)] student-content-panel">
          <div className="relative min-w-0 w-full md:min-h-0 md:flex-1">
            <div ref={scrollRef} className="min-w-0 md:h-full md:overflow-y-auto md:no-scrollbar relative z-10">
              {hasHeaderBlock ? (
                <StickyFilterHeader sticky={shouldStickHeader} isScrolled={isScrolled}>
                  <div className="mx-auto w-full max-w-[var(--container-max)] px-[var(--space-4)] pt-[var(--space-4)] pb-[var(--space-3)]">
                    <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-[var(--space-3)] sm:gap-[var(--space-4)]">
                      <div className="min-w-0 flex-1 max-w-3xl">
                        {sectionTitle && (
                          <h1 className="text-2xl sm:text-3xl font-bold text-ink-primary leading-tight">
                            {sectionTitle}
                          </h1>
                        )}
                        {sectionSubtitle && (
                          <p className="mt-[var(--space-1)] text-sm sm:text-base text-ink-secondary">
                            {sectionSubtitle}
                          </p>
                        )}
                      </div>

                      <div
                        className={[
                          'flex-col items-start sm:items-end gap-2 shrink-0',
                          headerAction ? 'flex' : 'hidden md:flex',
                        ].join(' ')}
                      >
                        <div className="hidden md:flex items-center gap-2 shrink-0">
                          <LanguageSwitch />
                          {renderAvatarMenu(true)}
                        </div>
                        {headerAction && <div className="shrink-0">{headerAction}</div>}
                      </div>
                    </div>

                    {filterBar && (
                      <div className="mt-[var(--space-4)]">{filterBar}</div>
                    )}
                  </div>
                </StickyFilterHeader>
              ) : (
                <div className="hidden md:flex items-center gap-2 absolute top-[var(--space-4)] end-[var(--space-4)] z-20">
                  <LanguageSwitch />
                  {renderAvatarMenu(true)}
                </div>
              )}

              {/* Workspace Section Content */}
              <div
                className={[
                  'mx-auto w-full min-w-0 max-w-[var(--container-max)] px-[var(--space-4)] pb-[var(--space-4)]',
                  hasHeaderBlock ? 'pt-[var(--space-2)]' : 'pt-[var(--space-3)] md:pt-[var(--space-4)]',
                ].join(' ')}
              >
                {children}
              </div>
            </div>
            <div aria-hidden="true" className="student-content-edge-bottom" />
          </div>
        </div>
      </main>

      {/* Mobile Fixed Bottom Dock — matches CreatorShell bottom dock color & style */}
      <nav
        aria-label={isAr ? 'تنقل الهاتف للإدارة' : 'Navigation mobile administration'}
        className="md:hidden fixed bottom-3 left-3 right-3 z-40 rounded-[var(--radius-lg)] bg-[var(--color-sidebar)] border border-white/15 shadow-[var(--shadow-elevated)] px-[var(--space-2)] py-[var(--space-1)]"
      >
        <div
          className="grid items-center gap-1"
          style={{
            gridTemplateColumns: `repeat(${primaryDisplayItems.length + (overflowMobileItems.length > 0 ? 1 : 0)}, minmax(0, 1fr))`,
          }}
        >
          {primaryDisplayItems.map((item) => {
            const Icon = item.icon;
            const active = activeSection === item.id;
            const label = isAr ? item.mobileLabelAr : item.mobileLabelFr;
            const badgeCount = badges[item.id] ?? 0;

            return (
              <Link
                key={item.id}
                to={item.to}
                aria-current={active ? 'page' : undefined}
                className={[
                  'relative flex flex-col items-center justify-center gap-0.5 min-h-[48px] rounded-[var(--radius-md)] origami-transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white',
                  active
                    ? 'bg-white/20 text-white font-semibold'
                    : 'text-white/85 hover:bg-white/15 hover:text-white',
                ].join(' ')}
              >
                <div className="relative">
                  <Icon
                    className="h-5 w-5 text-white"
                    weight={active ? 'bold' : 'regular'}
                    aria-hidden="true"
                  />
                  {badgeCount > 0 && (
                    <span className="absolute -top-1.5 -right-2.5 min-w-[16px] h-4 px-1 rounded-full bg-brand-azure text-[9px] font-bold text-white font-mono tabular-nums flex items-center justify-center">
                      {badgeCount}
                    </span>
                  )}
                </div>
                <span className="text-[10px] font-medium whitespace-nowrap">
                  {label}
                </span>
              </Link>
            );
          })}

          {overflowMobileItems.length > 0 && (
            <Popover open={moreMenuOpen} onOpenChange={setMoreMenuOpen}>
              <PopoverTrigger asChild>
                <button
                  type="button"
                  aria-expanded={moreMenuOpen}
                  aria-label={isAr ? 'أقسام أخرى للإدارة' : 'Autres sections administration'}
                  className={[
                    'flex flex-col items-center justify-center gap-0.5 min-h-[48px] rounded-[var(--radius-md)] origami-transition cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white',
                    isOverflowSectionActive
                      ? 'bg-white/20 text-white font-semibold'
                      : 'text-white/85 hover:bg-white/15 hover:text-white',
                  ].join(' ')}
                >
                  <DotsThreeIcon
                    className="h-5 w-5 text-white"
                    weight="bold"
                    aria-hidden="true"
                  />
                  <span className="text-[10px] font-medium whitespace-nowrap">
                    {isAr ? 'المزيد' : 'Plus'}
                  </span>
                </button>
              </PopoverTrigger>

              <PopoverContent
                side="top"
                align="end"
                sideOffset={12}
                className="w-[min(250px,calc(100vw-1.5rem))] p-2 z-50"
              >
                <div className="flex flex-col gap-1 max-h-[60vh] overflow-y-auto">
                  {overflowMobileItems.map((item) => {
                    const Icon = item.icon;
                    const active = activeSection === item.id;
                    const label = isAr ? item.labelAr : item.labelFr;
                    const badgeCount = badges[item.id] ?? 0;

                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => {
                          setMoreMenuOpen(false);
                          navigate(item.to);
                        }}
                        className={[
                          'flex items-center justify-between gap-2.5 w-full px-3 py-2.5 rounded-[var(--radius-sm)] text-xs font-semibold text-left rtl:text-right origami-transition cursor-pointer',
                          active
                            ? 'bg-brand-azure/12 text-brand-navy'
                            : 'text-ink-secondary hover:bg-surface-secondary hover:text-brand-navy',
                        ].join(' ')}
                      >
                        <span className="flex items-center gap-2.5 min-w-0">
                          <Icon
                            className={[
                              'h-4 w-4 shrink-0',
                              active ? 'text-brand-azure' : 'text-ink-muted',
                            ].join(' ')}
                            weight={active ? 'bold' : 'regular'}
                            aria-hidden="true"
                          />
                          <span className="truncate">{label}</span>
                        </span>
                        {badgeCount > 0 && (
                          <span className="shrink-0 inline-flex min-w-[18px] h-4 items-center justify-center rounded-full bg-brand-azure px-1 text-[10px] font-bold text-white font-mono tabular-nums">
                            {badgeCount}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </PopoverContent>
            </Popover>
          )}
        </div>
      </nav>
    </div>
  );
};
