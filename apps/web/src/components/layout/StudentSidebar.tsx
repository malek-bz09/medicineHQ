'use client';

import React, { useState } from 'react';
import { useLocale } from 'next-intl';
import { Link, useLocation } from '@/i18n/navigation';
import {
  BookOpenIcon,
  ExamIcon,
  FirstAidKitIcon,
  HouseIcon,
  QuestionIcon,
  SignOutIcon,
  UserIcon,
  type IconWeight,
} from '@phosphor-icons/react';
import { MedHQLogo } from '@/components/ui';

export interface StudentNavItem {
  id: string;
  labelFr: string;
  labelAr: string;
  to: string;
  matchPrefixes: string[];
  icon: React.ComponentType<{ className?: string; weight?: IconWeight; }>;
}

export interface StudentSidebarProps {
  onExpandedChange: (expanded: boolean) => void;
  onSignOut: () => Promise<void>;
}

export const STUDENT_SIDEBAR_ITEMS: StudentNavItem[] = [
  {
    id: 'home',
    labelFr: 'Accueil',
    labelAr: 'الرئيسية',
    to: '/learn',
    matchPrefixes: ['/learn'],
    icon: HouseIcon,
  },
  {
    id: 'courses',
    labelFr: 'Cours',
    labelAr: 'الدورات',
    to: '/courses',
    matchPrefixes: ['/courses'],
    icon: BookOpenIcon,
  },
  {
    id: 'qcm',
    labelFr: 'Banque QCM',
    labelAr: 'بنك QCM',
    to: '/qcm',
    matchPrefixes: ['/qcm'],
    icon: ExamIcon,
  },
  {
    id: 'opportunities',
    labelFr: 'Opportunités',
    labelAr: 'الفرص',
    to: '/opportunities',
    matchPrefixes: ['/opportunities'],
    icon: FirstAidKitIcon,
  },
  {
    id: 'questions',
    labelFr: 'Mes questions',
    labelAr: 'أسئلتي',
    to: '/questions',
    matchPrefixes: ['/questions'],
    icon: QuestionIcon,
  },
  {
    id: 'profile',
    labelFr: 'Profil',
    labelAr: 'الملف الشخصي',
    to: '/me',
    matchPrefixes: ['/me', '/account'],
    icon: UserIcon,
  },
];

export const StudentSidebar: React.FC<StudentSidebarProps> = ({
  onExpandedChange,
  onSignOut,
}) => {
  const [isHovered, setIsHovered] = useState(false);
  const location = useLocation();
  const locale = useLocale();
  const isAr = locale === 'ar';

  const isItemActive = (item: StudentNavItem) => {
    if (item.id === 'home') {
      return location.pathname === '/learn';
    }
    return item.matchPrefixes.some((prefix) => location.pathname.startsWith(prefix));
  };

  return (
    <aside
      aria-label={isAr ? 'الشريط الجانبي للطلاب' : 'Barre latérale étudiant'}
      onMouseEnter={() => {
        setIsHovered(true);
        onExpandedChange(true);
      }}
      onMouseLeave={() => {
        setIsHovered(false);
        onExpandedChange(false);
      }}
      className={[
        'hidden md:flex flex-col justify-between fixed top-[var(--space-3)] bottom-[var(--space-3)] z-50 select-none overflow-y-auto no-scrollbar',
        'rounded-[var(--radius-xl)] bg-[var(--color-sidebar)] shadow-[var(--shadow-soft)]',
        'transition-[width,box-shadow] duration-250 ease-out will-change-[width]',
        'motion-reduce:transition-none',
        isAr ? 'right-[var(--space-3)]' : 'left-[var(--space-3)]',
        isHovered
          ? 'w-[200px] shadow-[var(--shadow-elevated)]'
          : 'w-[64px]',
      ].join(' ')}
    >
      {/* Top Section: Logo + Navigation Items */}
      <div className="flex flex-col p-2 shrink-0">
        {/* Logo / Brandmark */}
        <div className="flex items-center h-12 px-2 mb-4">
          <Link
            to="/learn"
            className="flex items-center gap-3 overflow-hidden rounded-[var(--radius-sm)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-azure"
            aria-label="MedHQ"
          >
            <MedHQLogo size="sm" markOnly />
            <span
              className={[
                'font-heading font-bold text-sm text-white truncate whitespace-nowrap transition-opacity duration-200',
                isHovered ? 'opacity-100' : 'opacity-0 pointer-events-none w-0',
              ].join(' ')}
            >
              MedHQ
            </span>
          </Link>
        </div>

        {/* Navigation list */}
        <nav
          aria-label={isAr ? 'التنقل الرئيسي' : 'Navigation principale'}
          className="flex flex-col gap-1.5"
        >
          {STUDENT_SIDEBAR_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = isItemActive(item);
            const label = isAr ? item.labelAr : item.labelFr;

            return (
              <Link
                key={item.id}
                to={item.to}
                aria-current={active ? 'page' : undefined}
                title={!isHovered ? label : undefined}
                className={[
                  'group flex items-center h-11 px-1.5 rounded-[var(--radius-md)] relative overflow-hidden',
                  'origami-transition text-sm font-medium focus-visible:outline-none focus-visible:ring-2',
                  active
                    ? 'bg-white font-semibold text-[var(--color-sidebar)] focus-visible:ring-brand-azure'
                    : 'text-white hover:bg-white/15 focus-visible:ring-white',
                ].join(' ')}
              >
                <div className="shrink-0 flex items-center justify-center w-9 h-9">
                  <Icon
                    className={[
                      'h-5 w-5 transition-transform duration-200 group-hover:scale-105',
                      active ? 'text-[var(--color-sidebar)]' : 'text-white',
                    ].join(' ')}
                    weight={active ? 'bold' : 'regular'}
                    aria-hidden="true"
                  />
                </div>

                <span
                  className={[
                    'truncate whitespace-nowrap transition-opacity duration-200',
                    isAr ? 'mr-3' : 'ml-3',
                    isHovered ? 'opacity-100' : 'opacity-0 pointer-events-none w-0',
                  ].join(' ')}
                >
                  {label}
                </span>
              </Link>
            );
          })}
        </nav>
      </div>

      <div className="shrink-0 p-2">
        <button
          type="button"
          onClick={() => void onSignOut()}
          title={isAr ? 'تسجيل الخروج' : 'Déconnexion'}
          aria-label={isAr ? 'تسجيل الخروج' : 'Déconnexion'}
          className={[
            'group flex items-center h-11 w-full px-1.5 rounded-[var(--radius-md)] overflow-hidden',
            'text-white hover:bg-white/15 origami-transition cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white',
          ].join(' ')}
        >
          <span className="shrink-0 flex items-center justify-center w-9 h-9 rounded-[var(--radius-sm)]">
            <SignOutIcon
              className="h-5 w-5 text-white transition-transform group-hover:scale-105"
              aria-hidden="true"
            />
          </span>
          <span
            className={[
              'truncate whitespace-nowrap transition-opacity duration-200',
              isAr ? 'mr-3' : 'ml-3',
              isHovered ? 'opacity-100' : 'opacity-0 pointer-events-none w-0',
            ].join(' ')}
          >
            {isAr ? 'تسجيل الخروج' : 'Déconnexion'}
          </span>
        </button>
      </div>
    </aside>
  );
};
