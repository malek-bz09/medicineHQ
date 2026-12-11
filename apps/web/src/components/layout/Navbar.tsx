'use client';

import React, { useEffect, useState } from 'react';
import { useLocale } from 'next-intl';
import { Link, useLocation, useNavigate } from '@/i18n/navigation';
import {
  FirstAidKitIcon,
  GraduationCapIcon,
  HouseIcon,
  SignOutIcon,
  UserCircleIcon,
  UserPlusIcon,
} from '@phosphor-icons/react';
import { Button, MedHQLogo, Modal } from '@/components/ui';
import { useAuthModal } from '@/context/AuthModalContext';
import { useAuth } from '@/hooks/useAuth';
import { LanguageSwitch } from './LanguageSwitch';
import { PageContainer } from './PageContainer';

const NAV_LINKS_FR = [
  { label: 'Services', hash: '#services' },
  { label: 'Opportunités', hash: '#opportunites' },
  { label: 'Enseignants', hash: '#enseignants' },
];

const NAV_LINKS_AR = [
  { label: 'الخدمات', hash: '#services' },
  { label: 'الفرص', hash: '#opportunites' },
  { label: 'الأساتذة', hash: '#enseignants' },
];

const SIGN_OUT_LABEL = { fr: 'Se déconnecter', ar: 'تسجيل الخروج' } as const;

export interface NavbarProps {
  variant?: 'default' | 'scrolled-only';
  hideMobileTopStrip?: boolean;
}

const useNavbarNavigation = () => {
  const { user, status, signOut } = useAuth();
  const { openAuthModal } = useAuthModal();
  const location = useLocation();
  const navigate = useNavigate();
  const locale = useLocale();
  const isAr = locale === 'ar';
  const navLinks = isAr ? NAV_LINKS_AR : NAV_LINKS_FR;

  const handleAnchorClick = (hash: string) => {
    if (location.pathname !== '/') {
      navigate(`/${hash}`);
      return;
    }
    const el = document.querySelector(hash);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth' });
    }
  };

  const handleHomeClick = () => {
    if (location.pathname !== '/') {
      navigate('/');
      return;
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const getAuthenticatedDestination = () => {
    if (status === 'unverified') return { label: isAr ? 'تأكيد الحساب' : 'Vérifier mon compte', to: '/verify-email' };
    if (status === 'onboarding_required') return { label: isAr ? 'إكمال الملف الشخصي' : 'Finaliser mon profil', to: '/onboarding' };
    if (status === 'pending') return { label: isAr ? 'حالة الملف' : 'Statut du dossier', to: '/onboarding/pending' };
    if (status === 'refused') return { label: isAr ? 'حالة الملف' : 'Statut du dossier', to: '/onboarding/refused' };
    if (status === 'suspended') return { label: isAr ? 'حالة الحساب' : 'Statut du compte', to: '/onboarding/suspended' };
    if (user?.role === 'admin' || user?.role === 'super_admin') {
      return { label: isAr ? 'لوحة الإدارة' : 'Administration', to: '/admin' };
    }
    if (user?.role === 'teacher') {
      return { label: isAr ? 'فضاء الأستاذ' : 'Mon espace', to: '/teach' };
    }
    return { label: isAr ? 'فضاء خاص' : 'Mon espace', to: '/learn' };
  };

  return {
    user,
    signOut,
    openAuthModal,
    navigate,
    handleAnchorClick,
    handleHomeClick,
    authDestination: getAuthenticatedDestination(),
    isAr,
    navLinks,
  };
};

export const HeroNavbar: React.FC = () => {
  const { user, signOut, openAuthModal, navigate, handleAnchorClick, authDestination, isAr, navLinks } =
    useNavbarNavigation();

  return (
    <header className="w-full">
      <div className="rounded-[var(--radius-md)] bg-surface-primary/96 backdrop-blur-sm border border-line-subtle shadow-[var(--shadow-soft)] px-[var(--space-3)] sm:px-[var(--space-5)] lg:px-[var(--space-6)] h-[54px] sm:h-[60px] flex items-center justify-between gap-2 md:gap-3 lg:gap-8">
        {/* Brand wordmark */}
        <Link
          to="/"
          className="inline-flex items-center whitespace-nowrap shrink-0 rounded-[var(--radius-sm)]"
          aria-label="MedHQ Accueil"
        >
          <MedHQLogo size="sm" />
        </Link>

        {/* Desktop & Tablet navigation links */}
        <nav
          aria-label="Navigation principale"
          className="hidden md:flex items-center gap-3.5 lg:gap-7 text-[13px] lg:text-sm font-medium text-ink-secondary"
        >
          {navLinks.map((item) => (
            <button
              key={item.hash}
              type="button"
              onClick={() => handleAnchorClick(item.hash)}
              className="whitespace-nowrap shrink-0 hover:text-brand-azure origami-transition cursor-pointer py-1"
            >
              {item.label}
            </button>
          ))}
        </nav>

        {/* Auth Actions (Desktop & Mobile) */}
        <div className="flex items-center gap-1.5 sm:gap-[var(--space-2)] shrink-0">
          <LanguageSwitch />
          {user ? (
            <>
              <Button
                variant="primary"
                size="sm"
                onClick={() => navigate(authDestination.to)}
                className="!min-h-[36px] lg:!min-h-[40px] !px-3 lg:!px-[var(--space-4)] text-xs lg:text-sm max-w-[145px] lg:max-w-none"
              >
                {authDestination.label}
              </Button>
              <Button
                variant="ghost"
                size="sm"
                aria-label={isAr ? 'تسجيل الخروج' : 'Se déconnecter'}
                onClick={() => void signOut()}
                className="hidden md:inline-flex !px-2 lg:!px-2.5"
              >
                <SignOutIcon className="h-4 w-4" />
              </Button>
            </>
          ) : (
            <>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => openAuthModal('signin')}
                className="hidden sm:inline-flex !min-h-[36px] lg:!min-h-[40px] !px-2.5 lg:!px-[var(--space-4)] text-[13px] lg:text-sm"
              >
                {isAr ? 'تسجيل الدخول' : 'Se connecter'}
              </Button>
              <Button
                variant="primary"
                size="sm"
                onClick={() => openAuthModal('signup')}
                className="hidden sm:inline-flex !min-h-[36px] lg:!min-h-[40px] !px-3 lg:!px-[var(--space-4)] text-[13px] lg:text-sm"
              >
                {isAr ? 'إنشاء حساب' : 'S’inscrire'}
              </Button>
              <button
                type="button"
                aria-label={isAr ? 'تسجيل الدخول أو إنشاء حساب' : 'Se connecter ou s’inscrire'}
                onClick={() => openAuthModal('choose')}
                className="sm:hidden inline-flex items-center justify-center min-h-[44px] min-w-[44px] text-brand-navy hover:text-brand-azure transition-colors cursor-pointer"
              >
                <UserPlusIcon className="h-5 w-5" aria-hidden="true" />
              </button>
            </>
          )}
        </div>
      </div>
    </header>
  );
};

export const Navbar: React.FC<NavbarProps> = ({
  variant = 'default',
  hideMobileTopStrip = false,
}) => {
  const isScrolledOnly = variant === 'scrolled-only';
  const [isScrolled, setIsScrolled] = useState(false);
  const [isHeaderHidden, setIsHeaderHidden] = useState(false);
  const [accountSheetOpen, setAccountSheetOpen] = useState(false);
  const { user, signOut, openAuthModal, navigate, handleAnchorClick, handleHomeClick, authDestination, isAr, navLinks } =
    useNavbarNavigation();

  useEffect(() => {
    let frameId = 0;
    let hideTimeout: number | undefined;
    let lastScrollY = window.scrollY;

    const updateScrollState = () => {
      const thresholdEnter = 12;
      const thresholdExit = 4;

      const y = window.scrollY;
      setIsScrolled((prev) => {
        if (!prev && y > thresholdEnter) return true;
        if (prev && y < thresholdExit) return false;
        return prev;
      });
      if (!isScrolledOnly) {
        const scrollDelta = y - lastScrollY;
        if (y <= thresholdEnter) {
          if (hideTimeout) window.clearTimeout(hideTimeout);
          hideTimeout = undefined;
          setIsHeaderHidden(false);
        } else if (scrollDelta < -3) {
          if (hideTimeout) window.clearTimeout(hideTimeout);
          setIsHeaderHidden(false);
          hideTimeout = window.setTimeout(() => {
            setIsHeaderHidden(true);
            hideTimeout = undefined;
          }, 800);
        } else if (scrollDelta > 3) {
          if (hideTimeout) window.clearTimeout(hideTimeout);
          hideTimeout = undefined;
          setIsHeaderHidden(true);
        }
      }
      lastScrollY = y;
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
      if (hideTimeout) window.clearTimeout(hideTimeout);
    };
  }, [isScrolledOnly]);

  return (
    <>
      {/* Sticky Header: compositor-only transform/opacity transitions so scroll never stutters */}
      <header
        onFocusCapture={() => {
          if (!isScrolledOnly) setIsHeaderHidden(false);
        }}
        className={[
          'sticky top-0 z-40 w-full pointer-events-auto border-none transition-[opacity,transform] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none',
          isScrolledOnly
            ? [
                'fixed top-0 left-0 right-0',
                isScrolled ? 'opacity-100 translate-y-0' : 'opacity-0 -translate-y-4 pointer-events-none',
              ].join(' ')
            : isHeaderHidden
              ? 'opacity-0 -translate-y-full pointer-events-none'
              : 'opacity-100 translate-y-0',
        ].join(' ')}
      >
        {/* Lightweight gradient scrim when un-scrolled at top (no backdrop-blur + mask-image offscreen pass) */}
        <div
          aria-hidden="true"
          className={[
            'absolute inset-0 pointer-events-none bg-gradient-to-b from-[#0F213D]/40 to-transparent',
            'transition-opacity duration-250 ease-out',
            isScrolled ? 'opacity-0' : 'opacity-100',
          ].join(' ')}
        />

        <PageContainer className="relative z-10">
          {/* GPU-only transform wrapper (no padding/border-radius layout transitions on scroll) */}
          <div
            className={[
              'relative transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] will-change-transform',
              isScrolled ? 'translate-y-2 sm:translate-y-2.5' : 'translate-y-0',
            ].join(' ')}
          >
            {/* Dedicated blurry rectangle layer animated purely with opacity + scale */}
            <div
              aria-hidden="true"
              className={[
                'pointer-events-none absolute -inset-x-3 sm:-inset-x-4 lg:-inset-x-5 inset-y-0 -z-10 rounded-xl sm:rounded-2xl',
                'bg-white/70 backdrop-blur-md border border-white/60 shadow-[0_10px_30px_-4px_rgba(15,35,70,0.12)]',
                'transition-[opacity,transform] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] will-change-[opacity,transform]',
                isScrolled ? 'opacity-100 scale-100' : 'opacity-0 scale-[0.985]',
              ].join(' ')}
            />
            {/* Desktop Navigation */}
            <div className="hidden md:flex h-[64px] lg:h-[72px] items-center justify-between gap-3 lg:gap-8">
              {/* Zone 1: Brand wordmark */}
              <Link
                to="/"
                className="inline-flex items-center whitespace-nowrap shrink-0 rounded-[var(--radius-sm)]"
                aria-label="MedHQ Accueil"
              >
                <MedHQLogo size="sm" variant={isScrolled ? 'default' : 'inverse'} />
              </Link>

              {/* Zone 2: Single-line navigation links */}
              <nav
                aria-label="Navigation principale"
                className={[
                  'flex items-center gap-3.5 lg:gap-7 text-[13px] lg:text-sm font-medium transition-colors',
                  isScrolled ? 'text-brand-navy/90' : 'text-white/95',
                ].join(' ')}
              >
                {navLinks.map((item) => (
                  <button
                    key={item.hash}
                    type="button"
                    onClick={() => handleAnchorClick(item.hash)}
                    className={[
                      'whitespace-nowrap shrink-0 origami-transition cursor-pointer py-1',
                      isScrolled ? 'hover:text-brand-azure' : 'hover:text-brand-sky',
                    ].join(' ')}
                  >
                    {item.label}
                  </button>
                ))}
              </nav>

              {/* Zone 3: Sign In & Sign Up (or Authenticated Space) */}
              <div className="flex items-center gap-1.5 lg:gap-[var(--space-2)] shrink-0">
                <LanguageSwitch
                  className={isScrolled ? '' : '!text-white/90 hover:!text-white hover:!bg-white/10'}
                />
                {user ? (
                  <>
                    <Button
                      variant="primary"
                      size="sm"
                      onClick={() => navigate(authDestination.to)}
                      className="shadow-xs !min-h-[32px] lg:!min-h-[34px] !px-3 lg:!px-[var(--space-3)] text-xs lg:text-[13px] max-w-[145px] lg:max-w-none"
                    >
                      {authDestination.label}
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      aria-label={isAr ? 'تسجيل الخروج' : 'Se déconnecter'}
                      onClick={() => void signOut()}
                      className={[
                        '!min-h-[32px] !px-2 lg:!px-2.5',
                        isScrolled ? 'text-brand-navy' : 'text-white hover:bg-white/10',
                      ].join(' ')}
                    >
                      <SignOutIcon className="h-4 w-4" />
                    </Button>
                  </>
                ) : (
                  <>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => openAuthModal('signin')}
                      className={[
                        '!min-h-[32px] lg:!min-h-[34px] !px-2.5 lg:!px-[var(--space-3)] text-[13px]',
                        isScrolled ? 'text-brand-navy hover:text-brand-azure' : 'text-white hover:text-blue-200 hover:bg-white/10',
                      ].join(' ')}
                    >
                      {isAr ? 'تسجيل الدخول' : 'Se connecter'}
                    </Button>
                    <Button
                      variant="primary"
                      size="sm"
                      onClick={() => openAuthModal('signup')}
                      className="shadow-xs !min-h-[32px] lg:!min-h-[34px] !px-3 lg:!px-[var(--space-3)] text-[13px]"
                    >
                      {isAr ? 'إنشاء حساب' : 'S’inscrire'}
                    </Button>
                  </>
                )}
              </div>
            </div>

            {/* Mobile Top Strip */}
            {!hideMobileTopStrip && (
              <div className="md:hidden flex h-[58px] items-center justify-between gap-2">
                <Link to="/" aria-label="MedHQ Accueil" className="inline-flex items-center shrink-0">
                  <MedHQLogo size="sm" variant={isScrolled ? 'default' : 'inverse'} />
                </Link>

                <div className="flex items-center gap-1.5">
                  <LanguageSwitch
                    className={isScrolled ? '' : '!text-white/90 hover:!text-white hover:!bg-white/10'}
                  />
                  {user ? (
                    <Button
                      variant="primary"
                      size="sm"
                      onClick={() => navigate(authDestination.to)}
                      className="shadow-xs !min-h-[30px] !px-2.5 text-xs"
                    >
                      {authDestination.label}
                    </Button>
                  ) : (
                    <button
                      type="button"
                      aria-label="Se connecter ou s’inscrire"
                      onClick={() => openAuthModal('choose')}
                      className={[
                        'inline-flex items-center justify-center min-h-[38px] min-w-[38px] transition-colors cursor-pointer',
                        isScrolled ? 'text-brand-navy hover:text-brand-azure' : 'text-white hover:text-blue-200',
                      ].join(' ')}
                    >
                      <UserPlusIcon className="h-5 w-5" aria-hidden="true" />
                    </button>
                  )}
                </div>
              </div>
            )}
          </div>
        </PageContainer>
      </header>

      {!isScrolledOnly && isHeaderHidden && (
        <div
          aria-hidden="true"
          className="fixed inset-x-0 top-0 z-50 hidden h-4 md:block"
          onMouseEnter={() => setIsHeaderHidden(false)}
        />
      )}

      {/* Mobile Bottom Floating Glass Dock */}
      <nav
        aria-label="Navigation mobile"
        className="md:hidden fixed bottom-3 left-3 right-3 z-40 rounded-[var(--radius-lg)] bg-surface-primary/88 backdrop-blur-md border border-line-subtle shadow-[var(--shadow-elevated)] px-[var(--space-2)] py-[var(--space-1)]"
      >
        <div className={`grid items-center ${user ? 'grid-cols-4' : 'grid-cols-3'}`}>
          <button
            type="button"
            onClick={handleHomeClick}
            className="flex flex-col items-center justify-center gap-0.5 min-h-[48px] text-ink-secondary hover:text-brand-azure origami-transition cursor-pointer"
          >
            <HouseIcon className="h-5 w-5" aria-hidden="true" />
            <span className="text-[11px] font-medium whitespace-nowrap">{isAr ? 'الرئيسية' : 'Accueil'}</span>
          </button>

          <button
            type="button"
            onClick={() => handleAnchorClick('#services')}
            className="flex flex-col items-center justify-center gap-0.5 min-h-[48px] text-ink-secondary hover:text-brand-azure origami-transition cursor-pointer"
          >
            <GraduationCapIcon className="h-5 w-5" aria-hidden="true" />
            <span className="text-[11px] font-medium whitespace-nowrap">{isAr ? 'الخدمات' : 'Services'}</span>
          </button>

          <button
            type="button"
            onClick={() => handleAnchorClick('#opportunites')}
            className="flex flex-col items-center justify-center gap-0.5 min-h-[48px] text-ink-secondary hover:text-brand-azure origami-transition cursor-pointer"
          >
            <FirstAidKitIcon className="h-5 w-5" aria-hidden="true" />
            <span className="text-[11px] font-medium whitespace-nowrap">{isAr ? 'الفرص' : 'Carrière'}</span>
          </button>

          {user && (
            <button
              type="button"
              onClick={() => setAccountSheetOpen(true)}
              className="flex flex-col items-center justify-center gap-0.5 min-h-[48px] text-ink-secondary hover:text-brand-azure origami-transition cursor-pointer"
            >
              <UserCircleIcon className="h-5 w-5" aria-hidden="true" />
              <span className="text-[11px] font-medium whitespace-nowrap">{isAr ? 'الحساب' : 'Compte'}</span>
            </button>
          )}
        </div>
      </nav>

      {/* Mobile Account Action Modal (authenticated users) */}
      {user && (
        <Modal
          isOpen={accountSheetOpen}
          onClose={() => setAccountSheetOpen(false)}
          title={`${user.firstName} ${user.lastName}`}
          description={user.email}
          size="sm"
        >
          <div className="flex flex-col gap-[var(--space-3)]">
            <Button
              variant="primary"
              fullWidth
              onClick={() => {
                setAccountSheetOpen(false);
                navigate(authDestination.to);
              }}
            >
              {authDestination.label}
            </Button>
            <Button
              variant="outline"
              fullWidth
              leftIcon={<SignOutIcon className="h-4 w-4" />}
              onClick={() => {
                setAccountSheetOpen(false);
                void signOut();
              }}
            >
              {isAr ? SIGN_OUT_LABEL.ar : SIGN_OUT_LABEL.fr}
            </Button>
          </div>
        </Modal>
      )}
    </>
  );
};
