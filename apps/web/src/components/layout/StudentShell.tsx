'use client';

import React, { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from '@/i18n/navigation';
import {
  ArrowRight,
  BookOpen,
  BriefcaseMedical,
  ChevronDown,
  ClipboardCheck,
  Clock,
  GraduationCap,
  LogOut,
  Settings,
  Stethoscope,
  User as UserIcon,
} from 'lucide-react';
import { Avatar, Button, MedHQLogo } from '@/components/ui';
import { LanguageSwitch } from './LanguageSwitch';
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
  children: React.ReactNode;
}

interface NavItem {
  id: string;
  label: string;
  mobileLabel: string;
  to: string;
  matchPrefixes: string[];
  icon: React.ComponentType<{ className?: string; strokeWidth?: number }>;
}

const STUDENT_NAV_ITEMS: NavItem[] = [
  {
    id: 'courses',
    label: 'Cours',
    mobileLabel: 'Cours',
    to: '/courses',
    matchPrefixes: ['/courses'],
    icon: BookOpen,
  },
  {
    id: 'quizzes',
    label: 'Banque QCM',
    mobileLabel: 'QCM',
    to: '/qcm',
    matchPrefixes: ['/qcm'],
    icon: ClipboardCheck,
  },
  {
    id: 'opportunities',
    label: 'Opportunités',
    mobileLabel: 'Offres',
    to: '/opportunities',
    matchPrefixes: ['/opportunities'],
    icon: BriefcaseMedical,
  },
  {
    id: 'my-learning',
    label: 'Mes cours',
    mobileLabel: 'Mes cours',
    to: '/learn',
    matchPrefixes: ['/learn', '/learn', '/learn'],
    icon: GraduationCap,
  },
];

export const StudentShell: React.FC<StudentShellProps> = ({
  title,
  subtitle,
  breadcrumb,
  headerAction,
  children,
}) => {
  const { user, signOut, switchMockStatus } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [isScrolled, setIsScrolled] = useState(false);

  useEffect(() => {
    let frameId = 0;
    const updateScrollState = () => {
      const y = window.scrollY;
      setIsScrolled((prev) => {
        if (!prev && y > 20) return true;
        if (prev && y < 8) return false;
        return prev;
      });
      frameId = 0;
    };

    const onScroll = () => {
      if (!frameId) {
        frameId = window.requestAnimationFrame(updateScrollState);
      }
    };

    updateScrollState();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      if (frameId) window.cancelAnimationFrame(frameId);
    };
  }, []);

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

  const isNavItemActive = (item: NavItem) =>
    item.matchPrefixes.some((prefix) =>
      prefix === '/learn' || prefix === '/learn' || prefix === '/learn'
        ? location.pathname === prefix
        : location.pathname.startsWith(prefix)
    );

  const handleSignOut = async () => {
    navigate('/', { replace: true });
    await signOut();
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
              <ChevronDown
                className="h-4 w-4 text-ink-muted hidden sm:block"
                strokeWidth={1.75}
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
              <ArrowRight className="h-4 w-4 text-brand-azure" strokeWidth={1.75} />
              <span className="font-semibold text-brand-navy">Access dashboard</span>
            </DropdownMenuItem>
          </>
        )}

        <DropdownMenuSeparator />

        <DropdownMenuItem onSelect={() => navigate('/me')}>
          <UserIcon className="h-4 w-4 text-brand-azure" strokeWidth={1.75} />
          <span>Profil</span>
        </DropdownMenuItem>

        <DropdownMenuItem onSelect={() => navigate('/account')}>
          <Settings className="h-4 w-4 text-brand-azure" strokeWidth={1.75} />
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
              <Stethoscope className="h-4 w-4 text-brand-azure" strokeWidth={1.75} />
              <span>{isTeacher ? 'Basculer vue Étudiant' : 'Tester vue Enseignant'}</span>
            </DropdownMenuItem>
            <DropdownMenuItem
              onSelect={() => {
                switchMockStatus('pending', 'student');
                navigate('/onboarding/pending');
              }}
            >
              <Clock className="h-4 w-4 text-ink-muted" strokeWidth={1.75} />
              <span>Tester vue « En attente »</span>
            </DropdownMenuItem>
          </>
        )}

        <DropdownMenuSeparator />

        <DropdownMenuItem onSelect={() => void handleSignOut()}>
          <LogOut className="h-4 w-4 text-ink-muted" strokeWidth={1.75} />
          <span>Déconnexion</span>
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );

  return (
    <div className="min-h-screen flex flex-col bg-surface-canvas overflow-x-clip">
      {/* Desktop Fixed Top Navbar — Matches Landing Page Navbar */}
      <header
        className={[
          'hidden md:block fixed top-0 left-0 right-0 z-40 w-full py-1 transition-colors duration-300',
          isScrolled ? 'bg-surface-canvas/75 backdrop-blur-sm' : 'pointer-events-none',
        ].join(' ')}
      >
        <div className="mx-auto w-full max-w-[var(--container-max)] px-[var(--space-4)] sm:px-[var(--space-6)] lg:px-[var(--space-8)]">
          <div
            className={[
              'relative md:flex md:items-center md:justify-between lg:grid lg:grid-cols-[1fr_auto_1fr] items-center h-[56px] gap-3 lg:gap-6 pointer-events-auto',
              'transition-[padding] duration-350 ease-[cubic-bezier(0.22,1,0.36,1)]',
              isScrolled ? 'px-3.5 lg:px-[var(--space-5)]' : 'px-0',
            ].join(' ')}
          >
            {/* Glassmorphic scroll backdrop matching landing navbar */}
            <div
              aria-hidden="true"
              className={[
                'absolute inset-0 -z-10 rounded-[var(--radius-md)]',
                'bg-surface-primary/88 backdrop-blur-md border border-line-subtle shadow-[var(--shadow-soft)]',
                'transition-[opacity,transform] duration-350 ease-[cubic-bezier(0.22,1,0.36,1)] will-change-[opacity,transform]',
                isScrolled ? 'opacity-100 scale-100' : 'opacity-0 scale-[0.985]',
              ].join(' ')}
            />

            {/* Left: Logo */}
            <div className="justify-self-start shrink-0">
              <Link
                to="/learn"
                className="inline-flex items-center whitespace-nowrap shrink-0 rounded-[var(--radius-sm)]"
                aria-label="MedHQ · Mes cours"
              >
                <MedHQLogo size="sm" />
              </Link>
            </div>

            {/* Center: Plain navigation links directly on background (NOT buttons) */}
            <nav
              aria-label={isTeacher ? 'Navigation principale enseignant' : 'Navigation principale étudiant'}
              className="justify-self-center flex items-center gap-4 lg:gap-7 text-[13px] lg:text-sm"
            >
              {STUDENT_NAV_ITEMS.map((item) => {
                const active = isNavItemActive(item);
                return (
                  <Link
                    key={item.id}
                    to={item.to}
                    aria-current={active ? 'page' : undefined}
                    className={[
                      'whitespace-nowrap shrink-0 py-1 origami-transition',
                      active
                        ? 'font-semibold text-brand-navy'
                        : 'font-medium text-ink-secondary hover:text-brand-azure',
                    ].join(' ')}
                  >
                    {item.label}
                  </Link>
                );
              })}
            </nav>

            {/* Right: Creator Dashboard shortcut (for teachers) + Avatar Dropdown Menu */}
            <div className="justify-self-end flex items-center gap-2.5 shrink-0">
              <LanguageSwitch />
              {isTeacher && (
                <Button
                  variant="primary"
                  size="sm"
                  className="!min-h-[36px] !px-3 lg:!px-3.5 text-xs"
                  rightIcon={<ArrowRight className="h-3.5 w-3.5" />}
                  onClick={() => navigate('/teach')}
                >
                  Access dashboard
                </Button>
              )}
              {renderAvatarMenu(false)}
            </div>
          </div>
        </div>
      </header>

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
              rightIcon={<ArrowRight className="h-3.5 w-3.5" />}
              onClick={() => navigate('/teach')}
            >
              Access dashboard
            </Button>
          )}
          {renderAvatarMenu(true)}
        </div>
      </div>

      {/* Main Content Area */}
      <main className="flex-1 min-w-0 pt-[var(--space-3)] md:pt-[76px] pb-24 md:pb-[var(--space-10)]">
        <div className="mx-auto w-full max-w-[var(--container-max)] px-[var(--space-4)] sm:px-[var(--space-6)] lg:px-[var(--space-8)] py-[var(--space-4)] lg:py-[var(--space-8)]">
          {(breadcrumb || title || subtitle || headerAction) && (
            <div className="mb-[var(--space-6)] flex flex-col sm:flex-row sm:items-end justify-between gap-[var(--space-4)]">
              <div className="min-w-0 max-w-3xl">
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
              {headerAction && <div className="shrink-0">{headerAction}</div>}
            </div>
          )}

          {children}
        </div>
      </main>

      {/* Mobile Fixed Bottom Floating Glass Dock — Matches Landing Page Mobile Navbar */}
      <nav
        aria-label={isTeacher ? 'Navigation mobile enseignant' : 'Navigation mobile étudiant'}
        className="md:hidden fixed bottom-3 left-3 right-3 z-40 rounded-[var(--radius-lg)] bg-surface-primary/88 backdrop-blur-md border border-line-subtle shadow-[var(--shadow-elevated)] px-[var(--space-2)] py-[var(--space-1)]"
      >
        <div className="grid grid-cols-4 items-center">
          {STUDENT_NAV_ITEMS.map((item) => {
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
                  strokeWidth={active ? 2.1 : 1.75}
                  aria-hidden="true"
                />
                <span className="text-[11px] font-medium whitespace-nowrap">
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
