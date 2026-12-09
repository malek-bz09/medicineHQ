'use client';

import React from 'react';
import { CreatorCoursesSection, CreatorShell, NewCourseLink } from '@/components/creator';
import { useCreatorLocale } from '@/components/creator/courseBuilderShared';

const STRINGS = {
  fr: {
    title: 'Mes cours',
    subtitle:
      'Créez vos cours, structurez-les en chapitres et leçons, puis soumettez-les pour revue.',
  },
  ar: {
    title: 'دروسي',
    subtitle: 'أنشئ دروسك، ونظّمها في فصول ودروس، ثم أرسلها للمراجعة.',
  },
} as const;

/** `/teach`: the teacher's course list (spec §9 Teacher routes). */
export const CreatorDashboardPage: React.FC = () => {
  const t = STRINGS[useCreatorLocale()];
  return (
    <CreatorShell
      activeSection="courses"
      sectionTitle={t.title}
      sectionSubtitle={t.subtitle}
      headerAction={<NewCourseLink />}
    >
      <CreatorCoursesSection />
    </CreatorShell>
  );
};

export default CreatorDashboardPage;
