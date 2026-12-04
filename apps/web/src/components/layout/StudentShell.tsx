'use client';

import React from 'react';
import { useLocale } from 'next-intl';
import { Link, useLocation, useNavigate } from '@/i18n/navigation';
import {
  BookOpenIcon,
  CaretDownIcon,
  ClockIcon,
  ExamIcon,
  FirstAidKitIcon,
  GearSixIcon,
  HouseIcon,
  ListBulletsIcon,
  QuestionIcon,
  SidebarSimpleIcon,
  SignOutIcon,
  StethoscopeIcon,
  UserIcon,
  XIcon,
  type IconWeight,
} from '@phosphor-icons/react';
import { Avatar, MedHQLogo, StickyFilterHeader } from '@/components/ui';
import { LanguageSwitch } from './LanguageSwitch';
import { StatusBanner } from './StatusBanner';
import { StudentSidebar } from './StudentSidebar';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/shadcn/dropdown-menu';
import { useAuth } from '@/hooks/useAuth';
import { USE_MOCKS } from '@/services/apiClient';

export interface StudentShellProps {
  title?: string;
  subtitle?: string;
  breadcrumb?: React.ReactNode;
  headerAction?: React.ReactNode;
  filterBar?: React.ReactNode;
  stickyHeader?: boolean;
  fullHeightContent?: boolean;
  detailPanel?: React.ReactNode;
  onCloseDetail?: () => void;
  masterListLabel?: string;
  children: React.ReactNode;
}

interface NavItem {
  id: string;
  label: string;
  mobileLabel: string;
  to: string;
  matchPrefixes: string[];
  icon: React.ComponentType<{ className?: string; weight?: IconWeight; }>;
}

const STUDENT_MOBILE_NAV_ITEMS: NavItem[] = [
  {
    id: 'my-learning',
    label: 'Accueil',
    mobileLabel: 'Accueil',
    to: '/learn',
    matchPrefixes: ['/learn'],
    icon: HouseIcon,
  },
  {
    id: 'courses',
    label: 'Cours',
    mobileLabel: 'Cours',
    to: '/courses',
    matchPrefixes: ['/courses'],
    icon: BookOpenIcon,
  },
  {
    id: 'quizzes',
    label: 'Banque QCM',
    mobileLabel: 'QCM',
    to: '/qcm',
    matchPrefixes: ['/qcm'],
    icon: ExamIcon,
  },
  {
    id: 'opportunities',
    label: 'Opportunités',
    mobileLabel: 'Offres',
    to: '/opportunities',
    matchPrefixes: ['/opportunities'],
    icon: FirstAidKitIcon,
  },
  {
    id: 'questions',
    label: 'Questions',
    mobileLabel: 'Questions',
    to: '/questions',
    matchPrefixes: ['/questions'],
    icon: QuestionIcon,
  },
];

const STRINGS = {
  fr: {
    profile: 'Profil',
    settings: 'Paramètres',
    testPending: 'Tester vue « En attente »',
    signOut: 'Déconnexion',
  },
  ar: {
    profile: 'الملف الشخصي',
    settings: 'الإعدادات',
    testPending: 'تجربة واجهة « قيد الانتظار »',
    signOut: 'تسجيل الخروج',
  },
} as const;

export const StudentShell: React.FC<StudentShellProps> = ({
  title,
  subtitle,
  breadcrumb,
  headerAction,
  filterBar,
  stickyHeader,
  fullHeightContent = false,
  detailPanel,
  onCloseDetail,
  masterListLabel,
  children,
}) => {
  const { user, signOut, switchMockStatus } = useAuth();
  const [isSidebarExpanded, setIsSidebarExpanded] = React.useState(false);
  const [isMasterScrolled, setIsMasterScrolled] = React.useState(false);
  const [isMasterListOpen, setIsMasterListOpen] = React.useState(true);
  const [masterPanelWidth, setMasterPanelWidth] = React.useState(420);
  const mainPanelRef = React.useRef<HTMLElement>(null);
  const masterPanelRef = React.useRef<HTMLDivElement>(null);
  const masterScrollRef = React.useRef<HTMLDivElement>(null);
  const resizeStartRef = React.useRef<{ x: number; width: number } | null>(null);
  const prevHasDetailRef = React.useRef(false);
  const location = useLocation();
  const navigate = useNavigate();
  const locale = useLocale();
  const isAr = locale === 'ar';
  const s = STRINGS[isAr ? 'ar' : 'fr'];
  const hasDetail = Boolean(detailPanel);
  const shouldStickHeader = stickyHeader ?? Boolean(filterBar);

  React.useEffect(() => {
    const desktopQuery = window.matchMedia('(min-width: 64rem)');
    const syncInitial = (matchesDesktop: boolean) => {
      setIsMasterListOpen(matchesDesktop);
    };

    // The open state only matters while a detail panel is shown, and it is
    // re-synced each time one opens, so nothing to reset when it closes.
    if (!prevHasDetailRef.current && hasDetail) {
      syncInitial(desktopQuery.matches);
    }
    prevHasDetailRef.current = hasDetail;

    const handleChange = (event: MediaQueryListEvent) => {
      if (hasDetail) {
        syncInitial(event.matches);
      }
    };
    desktopQuery.addEventListener('change', handleChange);
    return () => desktopQuery.removeEventListener('change', handleChange);
  }, [hasDetail]);

  // On mobile, collapse the master list when navigating to another detail
  // (state adjusted during render when the pathname changes).
  const [prevPathname, setPrevPathname] = React.useState(location.pathname);
  if (prevPathname !== location.pathname) {
    setPrevPathname(location.pathname);
    if (
      hasDetail &&
      typeof window !== 'undefined' &&
      window.matchMedia('(max-width: 47.99rem)').matches
    ) {
      setIsMasterListOpen(false);
    }
  }

  React.useEffect(() => {
    if (!shouldStickHeader) return;

    const scrollEl = masterScrollRef.current;
    const checkScroll = () => {
      const panelScrollTop = scrollEl?.scrollTop ?? 0;
      const windowScrollTop =
        window.scrollY || document.documentElement.scrollTop || 0;
      setIsMasterScrolled(panelScrollTop > 8 || windowScrollTop > 8);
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
  }, [detailPanel, location.pathname, shouldStickHeader]);

  const isTeacher = user?.role === 'teacher';
  const fullName = user
    ? `${user.firstName} ${user.lastName}`
    : isTeacher
      ? 'Enseignant MedHQ'
      : 'Étudiant MedHQ';
  const roleCaption = isTeacher
    ? user?.specialty
      ? `Enseignant · ${user.specialty}`
      : 'Enseignant accrédité'
    : user?.academicLevel || 'DFASM2 (5e année)';

  const isNavItemActive = (item: NavItem) => {
    if (item.id === 'my-learning') {
      return location.pathname === '/learn';
    }
    return item.matchPrefixes.some((prefix) => location.pathname.startsWith(prefix));
  };

  const handleSignOut = async () => {
    await signOut();
    navigate('/', { replace: true });
  };

  const getMaxMasterPanelWidth = () => {
    const layoutWidth = mainPanelRef.current?.getBoundingClientRect().width ?? 0;
    if (window.matchMedia('(min-width: 80rem)').matches) {
      return Math.min(420, layoutWidth);
    }
    if (window.matchMedia('(min-width: 64rem)').matches) {
      return Math.min(380, layoutWidth);
    }
    return Math.max(240, Math.min(340, layoutWidth * 0.38));
  };

  const handleResizePointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    const width = masterPanelRef.current?.getBoundingClientRect().width;
    if (width === undefined) return;
    resizeStartRef.current = { x: event.clientX, width };
    event.currentTarget.setPointerCapture(event.pointerId);
  };

  const handleResizePointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    const resizeStart = resizeStartRef.current;
    if (!resizeStart) return;
    const delta = isAr
      ? resizeStart.x - event.clientX
      : event.clientX - resizeStart.x;
    setMasterPanelWidth(
      Math.max(260, Math.min(getMaxMasterPanelWidth(), resizeStart.width + delta))
    );
  };

  const handleResizeKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    const increaseKey = isAr ? 'ArrowLeft' : 'ArrowRight';
    const decreaseKey = isAr ? 'ArrowRight' : 'ArrowLeft';
    if (event.key !== increaseKey && event.key !== decreaseKey) return;
    event.preventDefault();
    const currentWidth =
      masterPanelRef.current?.getBoundingClientRect().width ?? masterPanelWidth;
    const delta = event.key === increaseKey ? 24 : -24;
    setMasterPanelWidth(
      Math.max(
        260,
        Math.min(getMaxMasterPanelWidth(), Math.min(masterPanelWidth, currentWidth) + delta)
      )
    );
  };

  const renderAvatarMenu = (compact = false) => (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          aria-label="Menu du profil"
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
            <p className="text-xs text-ink-muted truncate">{roleCaption}</p>
          </div>
        </DropdownMenuLabel>

        <DropdownMenuSeparator />

        <DropdownMenuItem onSelect={() => navigate('/me')}>
          <UserIcon className="h-4 w-4 text-brand-azure" />
          <span>{s.profile}</span>
        </DropdownMenuItem>

        <DropdownMenuItem onSelect={() => navigate('/account')}>
          <GearSixIcon className="h-4 w-4 text-brand-azure" />
          <span>{s.settings}</span>
        </DropdownMenuItem>

        {USE_MOCKS && (
          <>
            <DropdownMenuSeparator />
            <DropdownMenuItem
              onSelect={() => {
                if (isTeacher) {
                  switchMockStatus('approved', 'student');
                  navigate('/learn');
                } else {
                  switchMockStatus('approved', 'teacher');
                  navigate('/teach');
                }
              }}
            >
              <StethoscopeIcon className="h-4 w-4 text-brand-azure" />
              <span>{isTeacher ? 'Basculer vue Étudiant' : 'Tester vue Enseignant'}</span>
            </DropdownMenuItem>
            <DropdownMenuItem
              onSelect={() => {
                switchMockStatus('pending', 'student');
                navigate('/onboarding/pending');
              }}
            >
              <ClockIcon className="h-4 w-4 text-ink-muted" />
              <span>{s.testPending}</span>
            </DropdownMenuItem>
          </>
        )}

        <DropdownMenuSeparator />

        <DropdownMenuItem onSelect={() => void handleSignOut()}>
          <SignOutIcon className="h-4 w-4 text-ink-muted" />
          <span>{s.signOut}</span>
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );

  const resolvedListLabel = masterListLabel || (isAr ? 'القائمة' : 'la liste');
  const toggleListLabel = isMasterListOpen
    ? isAr
      ? `إخفاء ${resolvedListLabel}`
      : `Masquer ${resolvedListLabel}`
    : isAr
      ? `عرض ${resolvedListLabel}`
      : `Afficher ${resolvedListLabel}`;

  const closeDetailButton = onCloseDetail ? (
    <button
      type="button"
      aria-label={isAr ? 'إغلاق تفاصيل المقرر' : 'Fermer les détails du cours'}
      onClick={onCloseDetail}
      className="inline-flex h-8 w-8 items-center justify-center rounded-[var(--radius-sm)] text-ink-muted hover:bg-white/70 hover:text-ink-primary origami-transition cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-azure"
    >
      <XIcon className="h-4 w-4" aria-hidden="true" />
    </button>
  ) : null;

  return (
    <div className="student-shell min-h-screen flex flex-col bg-surface-canvas overflow-x-clip">
      {/* Desktop Fixed Left Sidebar */}
      <StudentSidebar
        onExpandedChange={setIsSidebarExpanded}
        onSignOut={handleSignOut}
      />

      {/* Mobile Compact Top Strip (Logo + Creator Shortcut + Avatar Menu) */}
      <div className="md:hidden w-full pt-[var(--space-3)] pb-[var(--space-1)] px-[var(--space-4)] flex items-center justify-between gap-3">
        <Link
          to="/learn"
          aria-label="MedHQ · Mes cours"
          className="inline-flex items-center shrink-0"
        >
          <MedHQLogo size="sm" />
        </Link>
        <div className="flex items-center gap-2 shrink-0">
          <LanguageSwitch />
          {renderAvatarMenu(true)}
        </div>
      </div>

      {/* Main Content Area — Offset for collapsed sidebar on desktop */}
      <main
        ref={mainPanelRef}
        className={[
          'flex flex-1 flex-col md:flex-row min-w-0 pt-[var(--space-2)] pb-24 md:fixed md:top-[var(--space-3)] md:bottom-[var(--space-3)] md:gap-[var(--space-3)] md:overflow-hidden md:p-0 md:transition-[left,right] md:duration-250 md:ease-out motion-reduce:transition-none',
          detailPanel && isMasterListOpen ? 'course-detail-open' : '',
          isAr
            ? isSidebarExpanded
              ? 'md:left-[var(--space-3)] md:right-[224px]'
              : 'md:left-[var(--space-3)] md:right-[88px]'
            : isSidebarExpanded
              ? 'md:left-[224px] md:right-[var(--space-3)]'
              : 'md:left-[88px] md:right-[var(--space-3)]',
        ].join(' ')}
        style={
          detailPanel && isMasterListOpen
            ? ({
                '--course-list-width': `${masterPanelWidth}px`,
              } as React.CSSProperties)
            : undefined
        }
      >
        {detailPanel && (
          <div className="md:hidden order-2 flex items-center justify-between gap-2 px-[var(--space-3)] pt-[var(--space-3)]">
            <button
              type="button"
              aria-expanded={isMasterListOpen}
              aria-controls="student-master-list-panel"
              onClick={() => {
                setIsMasterListOpen((open) => {
                  const next = !open;
                  if (next) {
                    requestAnimationFrame(() => {
                      masterPanelRef.current?.scrollIntoView({
                        behavior: 'smooth',
                        block: 'nearest',
                      });
                    });
                  }
                  return next;
                });
              }}
              className="inline-flex items-center gap-2 rounded-[var(--radius-md)] border border-line-default bg-surface-primary px-3 py-2 text-xs font-semibold text-brand-navy shadow-xs origami-transition cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-azure"
            >
              <ListBulletsIcon className="h-4 w-4 text-brand-azure shrink-0" aria-hidden="true" />
              <span>{toggleListLabel}</span>
              <CaretDownIcon
                className={[
                  'h-3.5 w-3.5 text-ink-muted transition-transform duration-200',
                  isMasterListOpen ? 'rotate-180' : '',
                ].join(' ')}
                aria-hidden="true"
              />
            </button>
            {closeDetailButton}
          </div>
        )}

        <div
          id="student-master-list-panel"
          ref={masterPanelRef}
          className={[
            'course-list-panel md:order-none md:relative md:h-full md:flex-none md:min-w-0 md:flex-col md:overflow-hidden md:rounded-[var(--radius-xl)] md:shadow-[var(--shadow-soft)] md:transition-[width] md:duration-300 student-content-panel',
            detailPanel
              ? isMasterListOpen
                ? 'order-3 mx-[var(--space-3)] mt-[var(--space-3)] max-h-[60dvh] overflow-y-auto rounded-[var(--radius-xl)] shadow-[var(--shadow-soft)] md:mx-0 md:mt-0 md:max-h-none md:flex'
                : 'hidden'
              : 'md:flex md:w-full',
          ].join(' ')}
        >
          <div className="relative md:min-h-0 md:flex-1">
            <div ref={masterScrollRef} className="md:h-full md:overflow-y-auto md:no-scrollbar">
              {(breadcrumb || title || subtitle || headerAction || filterBar || !detailPanel) && (
                <StickyFilterHeader
                  sticky={shouldStickHeader}
                  isScrolled={shouldStickHeader && isMasterScrolled}
                >
                  <div className="mx-auto w-full max-w-[var(--container-max)] px-[var(--space-4)] pt-[var(--space-4)] pb-[var(--space-3)]">
                    {(breadcrumb || title || subtitle || headerAction || !detailPanel) && (
                      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-[var(--space-3)] sm:gap-[var(--space-4)]">
                        <div className="min-w-0 flex-1 max-w-3xl">
                          {breadcrumb && (
                            <div className="mb-[var(--space-2)] text-xs font-medium text-ink-muted">
                              {breadcrumb}
                            </div>
                          )}
                          {title && (
                            <h1 className="text-2xl sm:text-3xl font-bold text-ink-primary leading-tight">
                              {title}
                            </h1>
                          )}
                          {subtitle && (
                            <p className="mt-[var(--space-1)] text-sm sm:text-base text-ink-secondary">
                              {subtitle}
                            </p>
                          )}
                        </div>
                        {(headerAction || !detailPanel) && (
                          <div className="flex flex-col items-end gap-2 shrink-0">
                            {!detailPanel && (
                              <div className="hidden md:flex items-center gap-2 shrink-0">
                                <LanguageSwitch />
                                {renderAvatarMenu(true)}
                              </div>
                            )}
                            {headerAction && <div className="shrink-0">{headerAction}</div>}
                          </div>
                        )}
                      </div>
                    )}

                    {filterBar && (
                      <div
                        className={
                          breadcrumb || title || subtitle || headerAction
                            ? 'mt-[var(--space-4)]'
                            : ''
                        }
                      >
                        {filterBar}
                      </div>
                    )}
                  </div>
                </StickyFilterHeader>
              )}

              <div
                className={[
                  'mx-auto w-full max-w-[var(--container-max)] px-[var(--space-4)] pb-[var(--space-4)] pt-[var(--space-2)]',
                  fullHeightContent ? 'md:flex md:flex-col' : '',
                ].join(' ')}
              >
                <StatusBanner />
                {children}
              </div>
            </div>
            <div aria-hidden="true" className="student-content-edge-bottom" />
          </div>
        </div>

        {detailPanel && (
          <>
            {isMasterListOpen && (
              <div
                role="separator"
                aria-label={isAr ? 'تغيير عرض قائمة الدورات' : 'Redimensionner la liste des cours'}
                aria-orientation="vertical"
                aria-valuemin={240}
                aria-valuemax={420}
                aria-valuenow={Math.round(masterPanelWidth)}
                tabIndex={0}
                onPointerDown={handleResizePointerDown}
                onPointerMove={handleResizePointerMove}
                onPointerUp={() => {
                  resizeStartRef.current = null;
                }}
                onPointerCancel={() => {
                  resizeStartRef.current = null;
                }}
                onKeyDown={handleResizeKeyDown}
                className="hidden md:flex w-4 -mx-3.5 shrink-0 touch-none cursor-col-resize items-center justify-center rounded-full outline-none hover:bg-brand-azure/10 focus-visible:ring-2 focus-visible:ring-brand-azure"
              >
                <span className="h-10 w-0.5 rounded-full bg-brand-navy/35" />
              </div>
            )}
            <div className="order-1 md:order-none mx-[var(--space-3)] rounded-[var(--radius-xl)] shadow-[var(--shadow-soft)] overflow-hidden md:mx-0 md:relative md:flex md:h-full md:min-w-0 md:flex-1 md:flex-col md:rounded-[var(--radius-xl)] student-content-panel">
              <div className="hidden md:flex items-center justify-between gap-3 px-[var(--space-4)] py-[var(--space-2)] border-b border-line-subtle/60 shrink-0">
                <button
                  type="button"
                  aria-expanded={isMasterListOpen}
                  aria-controls="student-master-list-panel"
                  onClick={() => setIsMasterListOpen((open) => !open)}
                  className="inline-flex items-center gap-2 rounded-[var(--radius-md)] border border-line-default bg-white/80 hover:bg-white px-3 py-1.5 text-xs font-semibold text-brand-navy shadow-xs origami-transition cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-azure"
                >
                  <SidebarSimpleIcon className="h-4 w-4 text-brand-azure shrink-0" aria-hidden="true" />
                  <span>{toggleListLabel}</span>
                </button>
                <div className="flex items-center gap-2">
                  <LanguageSwitch />
                  {renderAvatarMenu(true)}
                  {closeDetailButton}
                </div>
              </div>
              <div className="relative md:min-h-0 md:flex-1">
                <div className="md:h-full md:overflow-y-auto md:no-scrollbar">
                  <div className="mx-auto w-full max-w-[var(--container-max)] p-3 sm:p-[var(--space-4)]">
                    {detailPanel}
                  </div>
                </div>
                <div aria-hidden="true" className="student-content-edge-top" />
                <div aria-hidden="true" className="student-content-edge-bottom" />
              </div>
            </div>
          </>
        )}
      </main>

      {/* Mobile Fixed Bottom Dock — matches PC sidebar color */}
      <nav
        aria-label={isTeacher ? 'Navigation mobile enseignant' : 'Navigation mobile étudiant'}
        className="md:hidden fixed bottom-3 left-3 right-3 z-40 rounded-[var(--radius-lg)] bg-[var(--color-sidebar)] border border-white/15 shadow-[var(--shadow-elevated)] px-[var(--space-2)] py-[var(--space-1)]"
      >
        <div className="grid grid-cols-5 items-center gap-1">
          {STUDENT_MOBILE_NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = isNavItemActive(item);
            return (
              <Link
                key={item.id}
                to={item.to}
                aria-current={active ? 'page' : undefined}
                className={[
                  'flex flex-col items-center justify-center gap-0.5 min-h-[48px] rounded-[var(--radius-md)] origami-transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white',
                  active
                    ? 'bg-white/20 text-white font-semibold'
                    : 'text-white/85 hover:bg-white/15 hover:text-white',
                ].join(' ')}
              >
                <Icon
                  className="h-5 w-5 text-white"
                  weight={active ? 'bold' : 'regular'}
                  aria-hidden="true"
                />
                <span className="text-[10px] font-medium whitespace-nowrap">
                  {item.mobileLabel}
                </span>
              </Link>
            );
          })}
        </div>
      </nav>
    </div>
  );
};
