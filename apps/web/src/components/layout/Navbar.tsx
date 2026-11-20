'use client';

import React, { useEffect, useState } from 'react';
import { useLocale } from 'next-intl';
import { Link, useLocation, useNavigate } from '@/i18n/navigation';
import {
  BookOpen,
  BriefcaseMedical,
  GraduationCap,
  Home,
  LogOut,
  UserPlus,
  UserRound,
} from 'lucide-react';
import { Button, MedHQLogo, Modal } from '@/components/ui';
import { useAuthModal } from '@/context/AuthModalContext';
import { useAuth } from '@/hooks/useAuth';
import { LanguageSwitch } from './LanguageSwitch';
import { PageContainer } from './PageContainer';

const NAV_LINKS_FR = [
  { label: 'Catégories', hash: '#categories' },
  { label: 'Services', hash: '#services' },
  { label: 'Opportunités', hash: '#opportunites' },
  { label: 'Enseignants', hash: '#enseignants' },
];

const NAV_LINKS_AR = [
  { label: 'التخصصات', hash: '#categories' },
  { label: 'الخدمات', hash: '#services' },
  { label: 'الفرص', hash: '#opportunites' },
  { label: 'الأساتذة', hash: '#enseignants' },
];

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
                <LogOut className="h-4 w-4" strokeWidth={1.75} />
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
                <UserPlus className="h-5 w-5" strokeWidth={1.75} aria-hidden="true" />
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
  const [accountSheetOpen, setAccountSheetOpen] = useState(false);
  const { user, signOut, openAuthModal, navigate, handleAnchorClick, handleHomeClick, authDestination, isAr, navLinks } =
    useNavbarNavigation();

  useEffect(() => {
    let frameId = 0;
    const scrollThresholdEnter = isScrolledOnly ? 340 : 24;
    const scrollThresholdExit = isScrolledOnly ? 290 : 10;

    const updateScrollState = () => {
      const y = window.scrollY;
      setIsScrolled((prev) => {
        if (!prev && y > scrollThresholdEnter) return true;
        if (prev && y < scrollThresholdExit) return false;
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
  }, [isScrolledOnly]);

  return (
    <>
      {/* Desktop Top Navbar */}
      <header
        className={[
          'hidden md:block z-40 w-full py-[var(--space-1)] pointer-events-none',
          isScrolledOnly
            ? [
                'fixed top-0 left-0 right-0 transition-[opacity,transform] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]',
                isScrolled ? 'opacity-100 translate-y-0' : 'opacity-0 -translate-y-4',
              ].join(' ')
            : 'sticky top-0',
        ].join(' ')}
      >
        <PageContainer>
          <div
            className={[
              'relative flex h-[56px] items-center justify-between gap-3 lg:gap-8',
              'transition-[transform,padding] duration-350 ease-[cubic-bezier(0.22,1,0.36,1)] will-change-transform',
              isScrolledOnly
                ? isScrolled
                  ? 'pointer-events-auto translate-y-1.5 px-3.5 lg:px-[var(--space-5)]'
                  : 'pointer-events-none translate-y-0 px-3.5 lg:px-[var(--space-5)]'
                : isScrolled
                  ? 'pointer-events-auto translate-y-1.5 px-3.5 lg:px-[var(--space-5)]'
                  : 'pointer-events-auto translate-y-0 px-0',
            ].join(' ')}
          >
            {/* Dedicated glassmorphic layer animated with compositor-only transform + opacity */}
            <div
              aria-hidden="true"
              className={[
                'absolute inset-0 -z-10 rounded-[var(--radius-md)]',
                'bg-surface-primary/88 backdrop-blur-md border border-line-subtle shadow-[var(--shadow-soft)]',
                'transition-[opacity,transform] duration-350 ease-[cubic-bezier(0.22,1,0.36,1)] will-change-[opacity,transform]',
                isScrolled ? 'opacity-100 scale-100' : 'opacity-0 scale-[0.985]',
              ].join(' ')}
            />
            {/* Zone 1: Brand wordmark */}
            <Link
              to="/"
              className="inline-flex items-center whitespace-nowrap shrink-0 rounded-[var(--radius-sm)]"
              aria-label="MedHQ Accueil"
            >
              <MedHQLogo size="sm" />
            </Link>

            {/* Zone 2: Single-line navigation links */}
            <nav
              aria-label="Navigation principale"
              className="flex items-center gap-3.5 lg:gap-7 text-[13px] lg:text-sm font-medium text-ink-secondary"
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

            {/* Zone 3: Sign In & Sign Up (or Authenticated Space) */}
            <div className="flex items-center gap-1.5 lg:gap-[var(--space-2)] shrink-0">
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
                    className="!px-2 lg:!px-2.5"
                  >
                    <LogOut className="h-4 w-4" strokeWidth={1.75} />
                  </Button>
                </>
              ) : (
                <>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => openAuthModal('signin')}
                    className="!min-h-[36px] lg:!min-h-[40px] !px-2.5 lg:!px-[var(--space-4)] text-[13px] lg:text-sm"
                  >
                    {isAr ? 'تسجيل الدخول' : 'Se connecter'}
                  </Button>
                  <Button
                    variant="primary"
                    size="sm"
                    onClick={() => openAuthModal('signup')}
                    className="!min-h-[36px] lg:!min-h-[40px] !px-3 lg:!px-[var(--space-4)] text-[13px] lg:text-sm"
                  >
                    {isAr ? 'إنشاء حساب' : 'S’inscrire'}
                  </Button>
                </>
              )}
            </div>
          </div>
        </PageContainer>
      </header>

      {/* Mobile Non-Sticky Compact Top Strip (when navbar is not embedded inside Hero) */}
      {!isScrolledOnly && !hideMobileTopStrip && (
        <div className="md:hidden w-full pt-[var(--space-2)] pb-[var(--space-2)]">
          <PageContainer>
            <div className="flex items-center justify-between gap-2">
              <Link to="/" aria-label="MedHQ Accueil" className="inline-flex items-center shrink-0">
                <MedHQLogo size="sm" />
              </Link>

              <div className="flex items-center gap-2">
                <LanguageSwitch />
                {user ? (
                <Button
                  variant="primary"
                  size="sm"
                  onClick={() => navigate(authDestination.to)}
                  className="!min-h-[36px] !px-3 text-xs"
                >
                  {authDestination.label}
                </Button>
              ) : (
                <button
                  type="button"
                  aria-label="Se connecter ou s’inscrire"
                  onClick={() => openAuthModal('choose')}
                  className="inline-flex items-center justify-center min-h-[44px] min-w-[44px] text-brand-navy hover:text-brand-azure transition-colors cursor-pointer"
                >
                  <UserPlus className="h-5 w-5" strokeWidth={1.75} aria-hidden="true" />
                </button>
              )}
              </div>
            </div>
          </PageContainer>
        </div>
      )}

      {/* Mobile Bottom Floating Glass Dock */}
      <nav
        aria-label="Navigation mobile"
        className="md:hidden fixed bottom-3 left-3 right-3 z-40 rounded-[var(--radius-lg)] bg-surface-primary/88 backdrop-blur-md border border-line-subtle shadow-[var(--shadow-elevated)] px-[var(--space-2)] py-[var(--space-1)]"
      >
        <div className={`grid items-center ${user ? 'grid-cols-5' : 'grid-cols-4'}`}>
          <button
            type="button"
            onClick={handleHomeClick}
            className="flex flex-col items-center justify-center gap-0.5 min-h-[48px] text-ink-secondary hover:text-brand-azure origami-transition cursor-pointer"
          >
            <Home className="h-5 w-5" strokeWidth={1.75} aria-hidden="true" />
            <span className="text-[11px] font-medium whitespace-nowrap">{isAr ? 'الرئيسية' : 'Accueil'}</span>
          </button>

          <button
            type="button"
            onClick={() => handleAnchorClick('#categories')}
            className="flex flex-col items-center justify-center gap-0.5 min-h-[48px] text-ink-secondary hover:text-brand-azure origami-transition cursor-pointer"
          >
            <BookOpen className="h-5 w-5" strokeWidth={1.75} aria-hidden="true" />
            <span className="text-[11px] font-medium whitespace-nowrap">{isAr ? 'الدورات' : 'Cours'}</span>
          </button>

          <button
            type="button"
            onClick={() => handleAnchorClick('#services')}
            className="flex flex-col items-center justify-center gap-0.5 min-h-[48px] text-ink-secondary hover:text-brand-azure origami-transition cursor-pointer"
          >
            <GraduationCap className="h-5 w-5" strokeWidth={1.75} aria-hidden="true" />
            <span className="text-[11px] font-medium whitespace-nowrap">{isAr ? 'الخدمات' : 'Services'}</span>
          </button>

          <button
            type="button"
            onClick={() => handleAnchorClick('#opportunites')}
            className="flex flex-col items-center justify-center gap-0.5 min-h-[48px] text-ink-secondary hover:text-brand-azure origami-transition cursor-pointer"
          >
            <BriefcaseMedical className="h-5 w-5" strokeWidth={1.75} aria-hidden="true" />
            <span className="text-[11px] font-medium whitespace-nowrap">{isAr ? 'الفرص' : 'Carrière'}</span>
          </button>

          {user && (
            <button
              type="button"
              onClick={() => setAccountSheetOpen(true)}
              className="flex flex-col items-center justify-center gap-0.5 min-h-[48px] text-ink-secondary hover:text-brand-azure origami-transition cursor-pointer"
            >
              <UserRound className="h-5 w-5" strokeWidth={1.75} aria-hidden="true" />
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
              leftIcon={<LogOut className="h-4 w-4" />}
              onClick={() => {
                setAccountSheetOpen(false);
                void signOut();
              }}
            >
              Se déconnecter
            </Button>
          </div>
        </Modal>
      )}
    </>
  );
};
