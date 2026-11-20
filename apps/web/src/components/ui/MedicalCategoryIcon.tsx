'use client';

import React from 'react';
import {
  AccidentAndEmergency,
  BiochemistryLaboratory,
  Body,
  Cardiology,
  DentalHygiene,
  Dermatology,
  EarsNoseAndThroat,
  Endocrinology,
  Gastroenterology,
  GeneralSurgery,
  Geriatrics,
  Gynecology,
  type HealthIcon,
  Hematology,
  Hepatology,
  IntensiveCareUnit,
  Nephrology,
  Neurology,
  Oncology,
  Opthalmology,
  Orthopaedics,
  Pediatrics,
  Pharmacy,
  Psychology,
  Radiology,
  Respirology,
  Rheumatology,
  Skeleton,
  Sonography,
  Stethoscope,
  Urology,
  VascularSurgery,
} from '@healthicons/react';

export interface MedicalCategoryIconProps {
  slug?: string;
  title?: string;
  size?: number;
  variant?: 'outline' | 'filled';
  className?: string;
}

const MEDICAL_ICON_RULES: Array<{ keywords: string[]; Icon: HealthIcon }> = [
  { keywords: ['cardiolog', 'cardio', 'vascul'], Icon: Cardiology },
  { keywords: ['neurolog', 'neuro', 'cerveau', 'brain'], Icon: Neurology },
  { keywords: ['anatom', 'histolog', 'embryolog'], Icon: Body },
  { keywords: ['osteolog', 'squelette', 'skeleton'], Icon: Skeleton },
  { keywords: ['pharmac', 'pharma', 'medicam', 'therapeut'], Icon: Pharmacy },
  { keywords: ['urgence', 'emergency', 'samu', 'secours'], Icon: AccidentAndEmergency },
  { keywords: ['reanimat', 'soins-intensif', 'critique', 'icu'], Icon: IntensiveCareUnit },
  { keywords: ['pediatr', 'neonat', 'enfant'], Icon: Pediatrics },
  { keywords: ['pneumo', 'respir', 'thorax', 'poumon'], Icon: Respirology },
  { keywords: ['imager', 'radiolog', 'xray', 'scanner', 'irm'], Icon: Radiology },
  { keywords: ['echograph', 'sonograph'], Icon: Sonography },
  { keywords: ['dermat', 'peau'], Icon: Dermatology },
  { keywords: ['endocrin', 'diabet', 'hormon'], Icon: Endocrinology },
  { keywords: ['gastro', 'digestif', 'intestin'], Icon: Gastroenterology },
  { keywords: ['hepat', 'foie', 'biliaire'], Icon: Hepatology },
  { keywords: ['gyneco', 'obstet', 'maieutiq', 'sage-femme'], Icon: Gynecology },
  { keywords: ['hemato', 'sang'], Icon: Hematology },
  { keywords: ['nephro', 'rein', 'renal'], Icon: Nephrology },
  { keywords: ['oncol', 'cancer'], Icon: Oncology },
  { keywords: ['ophtalm', 'ophthalm', 'oeil', 'vision'], Icon: Opthalmology },
  { keywords: ['orthop', 'traumat'], Icon: Orthopaedics },
  { keywords: ['rhumat', 'articul'], Icon: Rheumatology },
  { keywords: ['psych', 'mental'], Icon: Psychology },
  { keywords: ['urol'], Icon: Urology },
  { keywords: ['orl', 'oto-rhino', 'oreille', 'nez', 'gorge'], Icon: EarsNoseAndThroat },
  { keywords: ['vasculair'], Icon: VascularSurgery },
  { keywords: ['chirurg', 'surgery'], Icon: GeneralSurgery },
  { keywords: ['biolog', 'biochim', 'laboratoire'], Icon: BiochemistryLaboratory },
  { keywords: ['geriatr', 'vieillissement'], Icon: Geriatrics },
  { keywords: ['dent', 'odont', 'bucco'], Icon: DentalHygiene },
];

const normalizeTerm = (value: string): string =>
  value
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');

export const resolveMedicalCategoryIcon = (slug = '', title = ''): HealthIcon => {
  const haystack = `${normalizeTerm(slug)} ${normalizeTerm(title)}`;
  const match = MEDICAL_ICON_RULES.find((rule) =>
    rule.keywords.some((kw) => haystack.includes(kw))
  );
  return match ? match.Icon : Stethoscope;
};

export const MedicalCategoryIcon: React.FC<MedicalCategoryIconProps> = ({
  slug,
  title,
  size = 44,
  variant = 'outline',
  className = '',
}) => {
  const IconComponent = resolveMedicalCategoryIcon(slug, title);

  return (
    <IconComponent
      size={size}
      variant={variant}
      className={className}
      aria-hidden="true"
    />
  );
};
