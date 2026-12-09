'use client';

import React, { useState } from 'react';
import { useLocale } from 'next-intl';
import { Link } from '@/i18n/navigation';
import {
  BookOpenIcon,
  PlusCircleIcon,
  SignOutIcon,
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

/**
 * Teacher workspace sections. Only the course builder is in scope (spec §1);
 * the old demo sections (overview, live sessions, questions, publications,
 * quizzes, revenue) were removed and their routes redirect to `/teach`.
 */
export type CreatorSectionId = 'courses' | 'new-course';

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
    id: 'courses',
    labelFr: 'Mes cours',
    labelAr: 'دروسي',
    mobileLabelFr: 'Cours',
    mobileLabelAr: 'الدروس',
    to: '/teach',
    icon: BookOpenIcon,
  },
  {
    id: 'new-course',
    labelFr: 'Nouveau cours',
    labelAr: 'درس جديد',
    mobileLabelFr: 'Nouveau',
    mobileLabelAr: 'جديد',
    to: '/teach/courses/new',
    icon: PlusCircleIcon,
  },
];

export interface TeacherSidebarProps {
  activeSection: CreatorSectionId;
  onExpandedChange: (expanded: boolean) => void;
  onSignOut: () => Promise<void>;
}

export const TeacherSidebar: React.FC<TeacherSidebarProps> = ({
  activeSection,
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
