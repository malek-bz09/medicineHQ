'use client';

import React from 'react';
import { useLocale } from 'next-intl';
import { Link, useLocation, useNavigate } from '@/i18n/navigation';
import {
  ArrowRightIcon,
  BookOpenIcon,
  CaretDownIcon,
  ClockIcon,
  ExamIcon,
  FirstAidKitIcon,
  GearSixIcon,
  HouseIcon,
  QuestionIcon,
  SignOutIcon,
  StethoscopeIcon,
  UserIcon,
  XIcon,
  type IconWeight,
} from '@phosphor-icons/react';
import { Avatar, Button, MedHQLogo } from '@/components/ui';
import { LanguageSwitch } from './LanguageSwitch';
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

export const StudentShell: React.FC<StudentShellProps> = ({
  title,
  subtitle,
  breadcrumb,
  headerAction,
  filterBar,
  stickyHeader = true,
  fullHeightContent = false,
  detailPanel,
  onCloseDetail,
  children,
}) => {
  const { user, signOut, switchMockStatus } = useAuth();
  const [isSidebarExpanded, setIsSidebarExpanded] = React.useState(false);
  const [isMasterScrolled, setIsMasterScrolled] = React.useState(false);
  const [masterPanelWidth, setMasterPanelWidth] = React.useState(420);
  const mainPanelRef = React.useRef<HTMLElement>(null);
  const masterPanelRef = React.useRef<HTMLDivElement>(null);
  const masterScrollRef = React.useRef<HTMLDivElement>(null);
  const resizeStartRef = React.useRef<{ x: number; width: number } | null>(null);
  const location = useLocation();
  const navigate = useNavigate();
  const locale = useLocale();
  const isAr = locale === 'ar';

  React.useEffect(() => {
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
  }, [detailPanel, location.pathname]);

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
    return Math.max(260, Math.min(420, layoutWidth * 0.42));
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

        {isTeacher && (
          <>
            <DropdownMenuSeparator />
            <DropdownMenuItem onSelect={() => navigate('/teach')}>
              <ArrowRightIcon className="h-4 w-4 text-brand-azure" />
              <span className="font-semibold text-brand-navy">Access dashboard</span>
            </DropdownMenuItem>
          </>
        )}

        <DropdownMenuSeparator />

        <DropdownMenuItem onSelect={() => navigate('/me')}>
          <UserIcon className="h-4 w-4 text-brand-azure" />
          <span>Profil</span>
        </DropdownMenuItem>

        <DropdownMenuItem onSelect={() => navigate('/account')}>
          <GearSixIcon className="h-4 w-4 text-brand-azure" />
          <span>Paramètres</span>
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
                  navigate('/learn');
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
              <span>Tester vue « En attente »</span>
            </DropdownMenuItem>
          </>
        )}

        <DropdownMenuSeparator />

        <DropdownMenuItem onSelect={() => void handleSignOut()}>
          <SignOutIcon className="h-4 w-4 text-ink-muted" />
          <span>Déconnexion</span>
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );

  const closeDetailButton = onCloseDetail ? (
    <button
      type="button"
      aria-label={isAr ? 'إغلاق تفاصيل المقرر' : 'Fermer les détails du cours'}
      onClick={onCloseDetail}
      className="inline-flex h-8 w-8 items-center justify-center text-ink-muted hover:text-ink-primary origami-transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-azure"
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
          {isTeacher && (
            <Button
              variant="primary"
              size="sm"
              className="!min-h-[36px] !px-3 text-xs"
              rightIcon={<ArrowRightIcon className="h-3.5 w-3.5" />}
              onClick={() => navigate('/teach')}
            >
              Access dashboard
            </Button>
          )}
          {renderAvatarMenu(true)}
        </div>
      </div>

      {/* Main Content Area — Offset for collapsed sidebar on desktop */}
      <main
        ref={mainPanelRef}
        className={[
          'flex-1 min-w-0 pt-[var(--space-3)] pb-24 md:fixed md:top-[var(--space-3)] md:bottom-[var(--space-3)] md:flex md:gap-[var(--space-3)] md:overflow-hidden md:p-0 md:transition-[left,right] md:duration-250 md:ease-out motion-reduce:transition-none',
          detailPanel ? 'course-detail-open' : '',
          isAr
            ? isSidebarExpanded
              ? 'md:left-[var(--space-3)] md:right-[224px]'
              : 'md:left-[var(--space-3)] md:right-[88px]'
            : isSidebarExpanded
              ? 'md:left-[224px] md:right-[var(--space-3)]'
              : 'md:left-[88px] md:right-[var(--space-3)]',
        ].join(' ')}
        style={
          detailPanel
            ? ({
                '--course-list-width': `${masterPanelWidth}px`,
              } as React.CSSProperties)
            : undefined
        }
      >
        <div
          ref={masterPanelRef}
          className={[
            'course-list-panel md:relative md:flex md:h-full md:flex-none md:min-w-0 md:flex-col md:overflow-hidden md:rounded-[var(--radius-xl)] md:shadow-[var(--shadow-soft)] md:transition-[width] md:duration-300 student-content-panel',
            detailPanel ? '' : 'md:w-full',
          ].join(' ')}
        >
          <div className="relative md:min-h-0 md:flex-1">
            <div ref={masterScrollRef} className="md:h-full md:overflow-y-auto md:no-scrollbar">
              {(breadcrumb || title || subtitle || headerAction || filterBar || !detailPanel) && (
                <div
                  data-scrolled={stickyHeader && isMasterScrolled ? 'true' : 'false'}
                  className={[
                    stickyHeader
                      ? 'sticky top-0 z-30 border-b transition-[background-color,border-color,box-shadow,backdrop-filter] duration-250 ease-out motion-reduce:transition-none'
                      : 'relative',
                    stickyHeader && isMasterScrolled
                      ? 'student-header-frosted-sky backdrop-blur-[2px] border-brand-sky/50 shadow-[var(--shadow-soft)]'
                      : stickyHeader
                        ? 'bg-transparent border-transparent'
                        : '',
                  ]
                    .filter(Boolean)
                    .join(' ')}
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
                </div>
              )}

              <div
                className={[
                  'mx-auto w-full max-w-[var(--container-max)] px-[var(--space-4)] pb-[var(--space-4)] pt-[var(--space-2)]',
                  fullHeightContent ? 'lg:flex lg:flex-col' : '',
                ].join(' ')}
              >
                {children}
              </div>
            </div>
            <div aria-hidden="true" className="student-content-edge-bottom" />
          </div>
        </div>

        {detailPanel && (
          <>
            <div
              role="separator"
              aria-label={isAr ? 'تغيير عرض قائمة الدورات' : 'Redimensionner la liste des cours'}
              aria-orientation="vertical"
              aria-valuemin={260}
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
            <div className="md:relative md:flex md:h-full md:min-w-0 md:flex-1 md:flex-col md:overflow-hidden md:rounded-[var(--radius-xl)] md:shadow-[var(--shadow-soft)] student-content-panel">
              <div className="hidden md:flex absolute top-[var(--space-3)] right-[var(--space-4)] z-20 items-center gap-2">
                {isAr && closeDetailButton}
                <LanguageSwitch />
                {renderAvatarMenu(true)}
                {!isAr && closeDetailButton}
              </div>
              <div className="relative md:min-h-0 md:flex-1">
                <div className="md:h-full md:overflow-y-auto md:no-scrollbar">
                  <div className="mx-auto w-full max-w-[var(--container-max)] p-[var(--space-4)]">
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

      {/* Mobile Fixed Bottom Floating Glass Dock */}
      <nav
        aria-label={isTeacher ? 'Navigation mobile enseignant' : 'Navigation mobile étudiant'}
        className="md:hidden fixed bottom-3 left-3 right-3 z-40 rounded-[var(--radius-lg)] bg-surface-primary/88 backdrop-blur-md border border-line-subtle shadow-[var(--shadow-elevated)] px-[var(--space-2)] py-[var(--space-1)]"
      >
        <div className="grid grid-cols-5 items-center">
          {STUDENT_MOBILE_NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = isNavItemActive(item);
            return (
              <Link
                key={item.id}
                to={item.to}
                aria-current={active ? 'page' : undefined}
                className={[
                  'flex flex-col items-center justify-center gap-0.5 min-h-[48px] origami-transition',
                  active
                    ? 'text-brand-azure font-semibold'
                    : 'text-ink-secondary hover:text-brand-azure',
                ].join(' ')}
              >
                <Icon
                  className="h-5 w-5"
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
