'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from '@/i18n/navigation';
import {
  ArrowRightIcon,
  BookBookmarkIcon,
  BookOpenIcon,
  BroadcastIcon,
  CaretDownIcon,
  ChatCircleTextIcon,
  ExamIcon,
  GearSixIcon,
  GraduationCapIcon,
  ListIcon,
  SignOutIcon,
  SquaresFourIcon,
  StethoscopeIcon,
  UserIcon,
  WalletIcon,
  WrenchIcon,
  XIcon,
  type IconWeight,
} from '@phosphor-icons/react';
import { Avatar, Button, MedHQLogo } from '@/components/ui';
import { LanguageSwitch } from '@/components/layout/LanguageSwitch';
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

export type CreatorSectionId =
  | 'overview'
  | 'courses'
  | 'live-sessions'
  | 'questions'
  | 'books'
  | 'practical'
  | 'professional'
  | 'quizzes'
  | 'revenue';

export interface CreatorNavItem {
  id: CreatorSectionId;
  label: string;
  to: string;
  icon: React.ComponentType<{ className?: string; weight?: IconWeight; }>;
  badgeCount?: number;
}

export interface CreatorShellProps {
  activeSection: CreatorSectionId;
  sectionTitle: string;
  sectionSubtitle?: string;
  unansweredCount?: number;
  headerAction?: React.ReactNode;
  children: React.ReactNode;
}

const useSwipeToHide = (onHide: () => void) => {
  const [swipeX, setSwipeX] = useState(0);
  const [isSwiping, setIsSwiping] = useState(false);
  const gestureRef = useRef<{
    active: boolean;
    lockedHorizontal: boolean;
    aborted: boolean;
    startX: number;
    startY: number;
    lastX: number;
    didSwipe: boolean;
  }>({
    active: false,
    lockedHorizontal: false,
    aborted: false,
    startX: 0,
    startY: 0,
    lastX: 0,
    didSwipe: false,
  });

  const begin = useCallback((clientX: number, clientY: number) => {
    gestureRef.current = {
      active: true,
      lockedHorizontal: false,
      aborted: false,
      startX: clientX,
      startY: clientY,
      lastX: 0,
      didSwipe: false,
    };
  }, []);

  const move = useCallback((clientX: number, clientY: number) => {
    const g = gestureRef.current;
    if (!g.active || g.aborted) return;

    const dx = clientX - g.startX;
    const dy = clientY - g.startY;

    if (!g.lockedHorizontal) {
      if (Math.abs(dy) > 10 && Math.abs(dy) > Math.abs(dx)) {
        g.aborted = true;
        return;
      }
      if (dx < -12 && Math.abs(dx) > Math.abs(dy)) {
        g.lockedHorizontal = true;
        g.didSwipe = true;
        setIsSwiping(true);
      } else {
        return;
      }
    }

    const clamped = Math.min(0, Math.max(-260, dx));
    g.lastX = clamped;
    setSwipeX(clamped);
  }, []);

  const end = useCallback(() => {
    const g = gestureRef.current;
    if (!g.active) return;

    const shouldClose = g.lockedHorizontal && g.lastX < -60;
    g.active = false;
    g.lockedHorizontal = false;
    g.aborted = false;
    g.lastX = 0;

    setIsSwiping(false);
    setSwipeX(0);

    if (shouldClose) {
      onHide();
    }

    if (g.didSwipe) {
      window.setTimeout(() => {
        gestureRef.current.didSwipe = false;
      }, 60);
    }
  }, [onHide]);

  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => move(e.clientX, e.clientY);
    const handleMouseUp = () => end();
    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseup', handleMouseUp);
    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
    };
  }, [move, end]);

  const handlers = {
    onTouchStart: (e: React.TouchEvent) => {
      if (e.touches.length === 1) {
        begin(e.touches[0].clientX, e.touches[0].clientY);
      }
    },
    onTouchMove: (e: React.TouchEvent) => {
      if (e.touches.length === 1) {
        move(e.touches[0].clientX, e.touches[0].clientY);
      }
    },
    onTouchEnd: end,
    onTouchCancel: end,
    onMouseDown: (e: React.MouseEvent) => {
      if (e.button === 0) {
        begin(e.clientX, e.clientY);
      }
    },
    onClickCapture: (e: React.MouseEvent) => {
      if (gestureRef.current.didSwipe) {
        e.preventDefault();
        e.stopPropagation();
      }
    },
  };

  return { swipeX, isSwiping, handlers };
};

export const CreatorShell: React.FC<CreatorShellProps> = ({
  activeSection,
  sectionTitle,
  sectionSubtitle,
  unansweredCount = 0,
  headerAction,
  children,
}) => {
  const { user, signOut, switchMockStatus } = useAuth();
  const navigate = useNavigate();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [sidebarVisible, setSidebarVisible] = useState(true);

  const hideDesktopSidebar = useCallback(() => setSidebarVisible(false), []);
  const hideMobileSidebar = useCallback(() => setMobileMenuOpen(false), []);

  const desktopSwipe = useSwipeToHide(hideDesktopSidebar);
  const mobileSwipe = useSwipeToHide(hideMobileSidebar);

  const fullName = user ? `${user.firstName} ${user.lastName}` : 'Pr. Claire Dubois';
  const specialtyLabel = user?.specialty || 'Cardiologie';
  const titleLabel = user?.academicLevel || 'Enseignant accrédité MedHQ';

  const navGroups: Array<{ title: string; items: CreatorNavItem[] }> = [
    {
      title: 'Pilotage',
      items: [
        {
          id: 'overview',
          label: 'Vue d’ensemble',
          to: '/teach',
          icon: SquaresFourIcon,
        },
        {
          id: 'revenue',
          label: 'Revenus & Virements',
          to: '/teach/revenue',
          icon: WalletIcon,
        },
      ],
    },
    {
      title: 'Pédagogie',
      items: [
        {
          id: 'courses',
          label: 'Cours & Curriculum',
          to: '/teach/courses',
          icon: BookOpenIcon,
        },
        {
          id: 'quizzes',
          label: 'Créateur QCM',
          to: '/teach/quizzes',
          icon: ExamIcon,
        },
        {
          id: 'live-sessions',
          label: 'Sessions Live',
          to: '/teach/live-sessions',
          icon: BroadcastIcon,
        },
        {
          id: 'questions',
          label: 'Questions étudiants',
          to: '/teach/questions',
          icon: ChatCircleTextIcon,
          badgeCount: unansweredCount > 0 ? unansweredCount : undefined,
        },
      ],
    },
    {
      title: 'Publications & Ateliers',
      items: [
        {
          id: 'books',
          label: 'Livres & Manuels',
          to: '/teach/books',
          icon: BookBookmarkIcon,
        },
        {
          id: 'practical',
          label: 'Formations pratiques',
          to: '/teach/practical',
          icon: WrenchIcon,
        },
        {
          id: 'professional',
          label: 'Formations pro & DPC',
          to: '/teach/professional',
          icon: StethoscopeIcon,
        },
      ],
    },
  ];

  const handleSignOut = async () => {
    navigate('/', { replace: true });
    await signOut();
  };

  const renderSidebarContent = (
    onCloseSidebar: () => void,
    onItemClick?: () => void,
    isMobileDrawer = false
  ) => (
    <div className="flex flex-col h-full bg-brand-navy text-ink-inverse select-none">
      {/* Brand Header — Logo left, X close/hide icon only on top right */}
      <div className="px-[var(--space-5)] h-[64px] border-b border-white/10 flex items-center justify-between shrink-0">
        <Link
          to="/teach"
          onClick={onItemClick}
          className="inline-flex items-center gap-2.5 focus-visible:outline-none"
        >
          <MedHQLogo size="sm" variant="inverse" />
        </Link>

        <button
          type="button"
          aria-label="Masquer le menu créateur"
          onClick={onCloseSidebar}
          className="inline-flex h-9 w-9 -mr-2 items-center justify-center text-ink-inverse-muted hover:text-ink-inverse transition-colors cursor-pointer"
        >
          <XIcon className="h-4 w-4" />
        </button>
      </div>

      {/* Teacher Identity Strip */}
      <div className="px-[var(--space-5)] py-[var(--space-4)] border-b border-white/10 bg-white/[0.04]">
        <div className="flex items-center gap-3 min-w-0">
          <Avatar name={fullName} src={user?.avatarUrl} size="sm" />
          <div className="min-w-0">
            <p className="text-sm font-bold text-ink-inverse truncate">{fullName}</p>
            <p className="text-xs text-ink-inverse-muted truncate">{specialtyLabel}</p>
          </div>
        </div>
      </div>

      {/* Navigation Groups — Left-side scrollbar so active link fuses smoothly into bg-surface-canvas */}
      <nav
        aria-label="Navigation créateur"
        dir="rtl"
        className="creator-nav-scroll flex-1 overflow-y-auto overflow-x-hidden"
      >
        <div
          dir="ltr"
          className="pl-[var(--space-2)] pr-0 py-[var(--space-4)] flex flex-col gap-[var(--space-4)]"
        >
          {navGroups.map((group) => (
            <div key={group.title}>
              <p className="px-[var(--space-3)] mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-ink-inverse-muted/75">
                {group.title}
              </p>
              <ul className="flex flex-col gap-1">
                {group.items.map((item) => {
                  const Icon = item.icon;
                  const isActive = activeSection === item.id;
                  return (
                    <li key={item.id}>
                      <Link
                        to={item.to}
                        onClick={onItemClick}
                        aria-current={isActive ? 'page' : undefined}
                        className={[
                          'creator-nav-item flex items-center justify-between gap-2.5 pl-[var(--space-3)] min-h-[42px] text-sm',
                          !isMobileDrawer ? 'creator-nav-item-fused' : '',
                          isActive ? 'creator-nav-item--active' : '',
                          isActive
                            ? isMobileDrawer
                              ? 'bg-surface-canvas text-brand-navy font-bold rounded-[14px] pr-[var(--space-3)] mr-[var(--space-3)]'
                              : 'bg-surface-canvas text-brand-navy font-bold rounded-l-[14px] rounded-r-none pr-[var(--space-4)] mr-0'
                            : 'text-ink-inverse-muted hover:bg-white/10 hover:text-ink-inverse font-medium rounded-[14px] pr-[var(--space-3)] mr-[var(--space-3)]',
                        ].join(' ')}
                      >
                        <span className="flex items-center gap-2.5 min-w-0">
                          <Icon
                            className={[
                              'h-4 w-4 shrink-0 transition-colors duration-200 ease-out',
                              isActive ? 'text-brand-azure' : 'text-brand-sky/80',
                            ].join(' ')}
                            weight={isActive ? 'bold' : 'regular'}
                            aria-hidden="true"
                          />
                          <span className="truncate">{item.label}</span>
                        </span>

                        {typeof item.badgeCount === 'number' && item.badgeCount > 0 && (
                          <span className="inline-flex min-w-[20px] h-5 items-center justify-center rounded-full bg-brand-azure px-1.5 text-[11px] font-bold text-ink-inverse font-mono tabular-nums">
                            {item.badgeCount}
                          </span>
                        )}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </div>
      </nav>

      {/* Bottom Student Interface Return */}
      <div className="p-[var(--space-3)] border-t border-white/10 bg-brand-navy shrink-0">
        <button
          type="button"
          onClick={() => {
            onItemClick?.();
            navigate('/learn');
          }}
          className="w-full inline-flex items-center justify-between gap-2 px-[var(--space-3)] min-h-[40px] rounded-[12px] text-sm font-semibold text-ink-inverse hover:bg-white/10 transition-colors duration-200 cursor-pointer"
        >
          <span className="inline-flex items-center gap-2.5">
            <GraduationCapIcon className="h-4 w-4 text-brand-sky shrink-0" />
            <span>Vue étudiant</span>
          </span>
          <ArrowRightIcon className="h-3.5 w-3.5 text-ink-inverse-muted" />
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-surface-canvas overflow-x-clip">
      {/* Tablet & Desktop Animated Sidebar — Darkest Blue (#142B4D), swipe-left or X to hide */}
      <div
        aria-hidden={!sidebarVisible}
        className={[
          'hidden md:block md:shrink-0 overflow-x-clip transition-[width] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]',
          sidebarVisible ? 'md:w-[244px] lg:w-[256px]' : 'md:w-0 pointer-events-none',
        ].join(' ')}
      >
        <aside
          {...desktopSwipe.handlers}
          style={{
            transform: sidebarVisible
              ? `translateX(${desktopSwipe.swipeX}px)`
              : 'translateX(-100%)',
            transition: desktopSwipe.isSwiping
              ? 'none'
              : 'transform 300ms cubic-bezier(0.22, 1, 0.36, 1)',
          }}
          className="w-[244px] lg:w-[256px] sticky top-0 h-screen bg-brand-navy will-change-transform"
        >
          {renderSidebarContent(hideDesktopSidebar, undefined, false)}
        </aside>
      </div>

      {/* Mobile Phone Slide-Over Drawer — Smooth slide in/out + swipe-left to close */}
      <div
        aria-hidden={!mobileMenuOpen}
        className={[
          'fixed inset-0 z-50 md:hidden flex transition-opacity duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]',
          mobileMenuOpen ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none',
        ].join(' ')}
      >
        <div
          className="fixed inset-0 bg-brand-navy/45 backdrop-blur-[2px]"
          onClick={hideMobileSidebar}
          aria-hidden="true"
        />
        <aside
          {...mobileSwipe.handlers}
          style={{
            transform: mobileMenuOpen
              ? `translateX(${mobileSwipe.swipeX}px)`
              : 'translateX(-100%)',
            transition: mobileSwipe.isSwiping
              ? 'none'
              : 'transform 300ms cubic-bezier(0.22, 1, 0.36, 1)',
          }}
          className="relative z-10 w-[272px] max-w-[85vw] h-full bg-brand-navy shadow-[var(--shadow-elevated)] flex flex-col will-change-transform"
        >
          {renderSidebarContent(hideMobileSidebar, hideMobileSidebar, true)}
        </aside>
      </div>

      {/* Workspace Main Column */}
      <div className="flex-1 min-w-0 flex flex-col bg-surface-canvas">
        {/* Sticky Top Header Bar */}
        <header className="sticky top-0 z-30 h-[64px] bg-surface-canvas/95 backdrop-blur-md border-b border-line-subtle px-[var(--space-4)] sm:px-[var(--space-6)] lg:px-[var(--space-8)] flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              aria-label="Ouvrir le menu créateur"
              onClick={() => setMobileMenuOpen(true)}
              className="md:hidden inline-flex h-10 w-10 -ml-2 items-center justify-center text-brand-navy hover:text-brand-azure transition-colors cursor-pointer shrink-0"
            >
              <ListIcon className="h-5 w-5" />
            </button>

            {!sidebarVisible && (
              <button
                type="button"
                aria-label="Afficher le menu créateur"
                onClick={() => setSidebarVisible(true)}
                className="hidden md:inline-flex h-10 w-10 -ml-2 items-center justify-center text-brand-navy hover:text-brand-azure transition-colors cursor-pointer shrink-0"
              >
                <ListIcon className="h-5 w-5" />
              </button>
            )}

            <div className="min-w-0 flex items-center gap-2 text-xs sm:text-sm">
              <Link
                to="/teach"
                className="font-medium text-ink-muted hover:text-brand-azure hidden lg:inline"
              >
                Espace Créateur
              </Link>
              <span className="text-ink-muted hidden lg:inline" aria-hidden="true">
                /
              </span>
              <span className="font-semibold text-ink-primary truncate">{sectionTitle}</span>
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <LanguageSwitch />
            <Button
              variant="outline"
              size="sm"
              className="hidden sm:inline-flex !min-h-[38px]"
              leftIcon={<GraduationCapIcon className="h-4 w-4 text-brand-azure" />}
              onClick={() => navigate('/learn')}
            >
              Vue étudiant
            </Button>

            {headerAction}

            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button
                  type="button"
                  aria-label="Menu compte enseignant"
                  className="inline-flex items-center gap-1.5 py-1 hover:opacity-85 transition-opacity cursor-pointer focus-visible:outline-none"
                >
                  <Avatar name={fullName} src={user?.avatarUrl} size="sm" />
                  <CaretDownIcon className="h-4 w-4 text-ink-muted hidden sm:block" />
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-60">
                <DropdownMenuLabel className="font-normal">
                  <div className="flex flex-col space-y-0.5">
                    <p className="text-sm font-bold text-ink-primary truncate">{fullName}</p>
                    <p className="text-xs text-ink-muted truncate">{titleLabel}</p>
                  </div>
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem onSelect={() => navigate('/learn')}>
                  <GraduationCapIcon className="h-4 w-4 text-brand-azure" />
                  <span>Ouvrir la vue étudiant</span>
                </DropdownMenuItem>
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
                        switchMockStatus('approved', 'student');
                        navigate('/learn');
                      }}
                    >
                      <GraduationCapIcon className="h-4 w-4 text-ink-muted" />
                      <span>Basculer compte Étudiant</span>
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
          </div>
        </header>

        {/* Main Workspace Content */}
        <main className="flex-1 px-[var(--space-4)] sm:px-[var(--space-6)] lg:px-[var(--space-8)] py-[var(--space-6)] lg:py-[var(--space-8)]">
          <div className="mx-auto w-full max-w-[1220px]">
            <div className="mb-[var(--space-6)] flex flex-col sm:flex-row sm:items-end justify-between gap-4">
              <div className="min-w-0">
                <h1 className="text-2xl sm:text-3xl font-bold text-ink-primary leading-tight">
                  {sectionTitle}
                </h1>
                {sectionSubtitle && (
                  <p className="mt-1 text-sm sm:text-base text-ink-secondary">
                    {sectionSubtitle}
                  </p>
                )}
              </div>
            </div>

            {children}
          </div>
        </main>
      </div>
    </div>
  );
};
