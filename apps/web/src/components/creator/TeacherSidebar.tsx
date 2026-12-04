'use client';

import React, { useState } from 'react';
import { useLocale } from 'next-intl';
import { Link } from '@/i18n/navigation';
import {
  BookBookmarkIcon,
  BookOpenIcon,
  BroadcastIcon,
  ChatCircleTextIcon,
  ExamIcon,
  SignOutIcon,
  SquaresFourIcon,
  StethoscopeIcon,
  WalletIcon,
  WrenchIcon,
  type IconWeight,
} from '@phosphor-icons/react';
import { MedHQLogo } from '@/components/ui';

const STRINGS = {
  fr: {
    brand: 'MedHQ',
  },
  ar: {
    brand: 'MedHQ',
  },
} as const;

function useUi() {
  return STRINGS[useLocale() === 'ar' ? 'ar' : 'fr'];
}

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

export interface TeacherNavItem {
  id: CreatorSectionId;
  labelFr: string;
  labelAr: string;
  mobileLabelFr: string;
  mobileLabelAr: string;
  to: string;
  icon: React.ComponentType<{ className?: string; weight?: IconWeight }>;
}

export const TEACHER_NAV_ITEMS: TeacherNavItem[] = [
  {
    id: 'overview',
    labelFr: 'Vue d’ensemble',
    labelAr: 'نظرة عامة',
    mobileLabelFr: 'Aperçu',
    mobileLabelAr: 'نظرة عامة',
    to: '/teach',
    icon: SquaresFourIcon,
  },
  {
    id: 'courses',
    labelFr: 'Cours & Curriculum',
    labelAr: 'الدورات والمناهج',
    mobileLabelFr: 'Cours',
    mobileLabelAr: 'الدورات',
    to: '/teach/courses',
    icon: BookOpenIcon,
  },
  {
    id: 'quizzes',
    labelFr: 'Créateur QCM',
    labelAr: 'منشئ QCM',
    mobileLabelFr: 'QCM',
    mobileLabelAr: 'QCM',
    to: '/teach/quizzes',
    icon: ExamIcon,
  },
  {
    id: 'live-sessions',
    labelFr: 'Sessions Live',
    labelAr: 'جلسات مباشرة',
    mobileLabelFr: 'Live',
    mobileLabelAr: 'مباشر',
    to: '/teach/live-sessions',
    icon: BroadcastIcon,
  },
  {
    id: 'questions',
    labelFr: 'Questions étudiants',
    labelAr: 'أسئلة الطلاب',
    mobileLabelFr: 'Questions',
    mobileLabelAr: 'الأسئلة',
    to: '/teach/questions',
    icon: ChatCircleTextIcon,
  },
  {
    id: 'books',
    labelFr: 'Livres & Manuels',
    labelAr: 'الكتب والمراجع',
    mobileLabelFr: 'Livres',
    mobileLabelAr: 'الكتب',
    to: '/teach/books',
    icon: BookBookmarkIcon,
  },
  {
    id: 'practical',
    labelFr: 'Formations pratiques',
    labelAr: 'التدريبات العملية',
    mobileLabelFr: 'Pratique',
    mobileLabelAr: 'العملي',
    to: '/teach/practical',
    icon: WrenchIcon,
  },
  {
    id: 'professional',
    labelFr: 'Formations pro & DPC',
    labelAr: 'التكوين المهني',
    mobileLabelFr: 'Pro & DPC',
    mobileLabelAr: 'المهني',
    to: '/teach/professional',
    icon: StethoscopeIcon,
  },
  {
    id: 'revenue',
    labelFr: 'Revenus & Virements',
    labelAr: 'الأرباح والتحويلات',
    mobileLabelFr: 'Revenus',
    mobileLabelAr: 'الأرباح',
    to: '/teach/revenue',
    icon: WalletIcon,
  },
];

export interface TeacherSidebarProps {
  activeSection: CreatorSectionId;
  unansweredCount?: number;
  onExpandedChange: (expanded: boolean) => void;
  onSignOut: () => Promise<void>;
}

export const TeacherSidebar: React.FC<TeacherSidebarProps> = ({
  activeSection,
  unansweredCount = 0,
  onExpandedChange,
  onSignOut,
}) => {
  const ui = useUi();
  const [isHovered, setIsHovered] = useState(false);
  const locale = useLocale();
  const isAr = locale === 'ar';

  return (
    <aside
      aria-label={isAr ? 'الشريط الجانبي للأستاذ' : 'Barre latérale enseignant'}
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
        isHovered ? 'w-[236px] shadow-[var(--shadow-elevated)]' : 'w-[64px]',
      ].join(' ')}
    >
      {/* Top Section: Logo + Teacher Navigation Items */}
      <div className="flex flex-col p-2 shrink-0">
        <div className="flex items-center h-12 px-2 mb-3">
          <Link
            to="/teach"
            className="flex items-center gap-3 overflow-hidden rounded-[var(--radius-sm)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
            aria-label="MedHQ · Espace enseignant"
          >
            <MedHQLogo size="sm" markOnly />
            <span
              className={[
                'font-heading font-bold text-sm text-white truncate whitespace-nowrap transition-opacity duration-200',
                isHovered ? 'opacity-100' : 'opacity-0 pointer-events-none w-0',
              ].join(' ')}
            >
              {ui.brand}
            </span>
          </Link>
        </div>

        <nav
          aria-label={isAr ? 'تنقل الأستاذ' : 'Navigation enseignant'}
          className="flex flex-col gap-1"
        >
          {TEACHER_NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeSection === item.id;
            const label = isAr ? item.labelAr : item.labelFr;
            const badgeCount = item.id === 'questions' ? unansweredCount : 0;

            return (
              <Link
                key={item.id}
                to={item.to}
                aria-current={active ? 'page' : undefined}
                title={!isHovered ? label : undefined}
                className={[
                  'group flex items-center h-10 px-1.5 rounded-[var(--radius-md)] relative overflow-hidden',
                  'origami-transition text-sm font-medium text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white',
                  active ? 'bg-white/20 font-semibold' : 'hover:bg-white/15',
                ].join(' ')}
              >
                <div className="relative shrink-0 flex items-center justify-center w-9 h-9">
                  <Icon
                    className="h-5 w-5 text-white transition-transform duration-200 group-hover:scale-105"
                    weight={active ? 'bold' : 'regular'}
                    aria-hidden="true"
                  />
                  {!isHovered && badgeCount > 0 && (
                    <span className="absolute top-0.5 right-0.5 min-w-[15px] h-[15px] px-1 rounded-full bg-brand-azure text-[9px] font-bold text-white font-mono tabular-nums flex items-center justify-center">
                      {badgeCount}
                    </span>
                  )}
                </div>

                <span
                  className={[
                    'flex-1 truncate whitespace-nowrap transition-opacity duration-200',
                    isAr ? 'mr-3' : 'ml-3',
                    isHovered ? 'opacity-100' : 'opacity-0 pointer-events-none w-0',
                  ].join(' ')}
                >
                  {label}
                </span>

                {isHovered && badgeCount > 0 && (
                  <span className="shrink-0 inline-flex min-w-[20px] h-5 items-center justify-center rounded-full bg-brand-azure px-1.5 text-[11px] font-bold text-white font-mono tabular-nums">
                    {badgeCount}
                  </span>
                )}
              </Link>
            );
          })}
        </nav>
      </div>

      {/* Bottom Section: Sign Out */}
      <div className="shrink-0 p-2 flex flex-col gap-1 border-t border-white/10">
        <button
          type="button"
          onClick={() => void onSignOut()}
          title={!isHovered ? (isAr ? 'تسجيل الخروج' : 'Déconnexion') : undefined}
          aria-label={isAr ? 'تسجيل الخروج' : 'Déconnexion'}
          className={[
            'group flex items-center h-10 w-full px-1.5 rounded-[var(--radius-md)] overflow-hidden',
            'text-sm font-medium text-white hover:bg-white/15 origami-transition cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white',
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
