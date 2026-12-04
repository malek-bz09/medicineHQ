'use client';

import React, { useState } from 'react';
import { useLocale } from 'next-intl';
import { Link } from '@/i18n/navigation';
import { GraduationCapIcon, SignOutIcon } from '@phosphor-icons/react';
import { MedHQLogo } from '@/components/ui';
import type { AdminNavItem, AdminSection } from './adminTypes';

const STRINGS = {
  fr: {
    brand: 'MedHQ Admin',
  },
  ar: {
    brand: 'MedHQ Admin',
  },
} as const;

function useUi() {
  return STRINGS[useLocale() === 'ar' ? 'ar' : 'fr'];
}

export interface AdminSidebarProps {
  activeSection: AdminSection;
  navItems: AdminNavItem[];
  badges?: Partial<Record<AdminSection, number>>;
  onExpandedChange: (expanded: boolean) => void;
  onSignOut: () => Promise<void>;
}

export const AdminSidebar: React.FC<AdminSidebarProps> = ({
  activeSection,
  navItems,
  badges = {},
  onExpandedChange,
  onSignOut,
}) => {
  const ui = useUi();
  const [isHovered, setIsHovered] = useState(false);
  const locale = useLocale();
  const isAr = locale === 'ar';

  return (
    <aside
      aria-label={isAr ? 'الشريط الجانبي للإدارة' : 'Barre latérale administration'}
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
      {/* Top Section: Logo + Admin Navigation Items */}
      <div className="flex flex-col p-2 shrink-0">
        <div className="flex items-center h-12 px-2 mb-3">
          <Link
            to="/admin"
            className="flex items-center gap-3 overflow-hidden rounded-[var(--radius-sm)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
            aria-label="MedHQ · Administration"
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
          aria-label={isAr ? 'تنقل الإدارة' : 'Navigation administration'}
          className="flex flex-col gap-1"
        >
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeSection === item.id;
            const label = isAr ? item.labelAr : item.labelFr;
            const badgeCount = badges[item.id] ?? 0;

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

      {/* Bottom Section: Switch to Student View + Sign Out */}
      <div className="shrink-0 p-2 flex flex-col gap-1 border-t border-white/10">
        <Link
          to="/learn"
          title={!isHovered ? (isAr ? 'واجهة الطالب' : 'Vue étudiant') : undefined}
          className={[
            'group flex items-center h-10 w-full px-1.5 rounded-[var(--radius-md)] overflow-hidden',
            'text-sm font-medium text-white/90 hover:bg-white/15 hover:text-white origami-transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white',
          ].join(' ')}
        >
          <span className="shrink-0 flex items-center justify-center w-9 h-9 rounded-[var(--radius-sm)]">
            <GraduationCapIcon
              className="h-5 w-5 text-brand-sky transition-transform group-hover:scale-105"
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
            {isAr ? 'واجهة الطالب' : 'Vue étudiant'}
          </span>
        </Link>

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
