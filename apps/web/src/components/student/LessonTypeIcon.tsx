'use client';

import React from 'react';
import {
  ArrowSquareOutIcon,
  ClipboardTextIcon,
  FileArrowDownIcon,
  FileTextIcon,
  PlayCircleIcon,
  PresentationIcon,
} from '@phosphor-icons/react';
import type { LessonType } from '@/lib/api';

export const LESSON_TYPE_LABELS: Record<LessonType, string> = {
  video: 'Vidéo',
  article: 'Article',
  slides: 'Diaporama',
  file: 'Support PDF',
  youtube: 'Vidéo YouTube',
  link: 'Lien externe',
  qcm: 'QCM',
};

export const LessonTypeIcon: React.FC<{
  type: LessonType;
  className?: string;
}> = ({ type, className = 'h-4 w-4 shrink-0' }) => {
  switch (type) {
    case 'video':
      return <PlayCircleIcon className={className} aria-hidden="true" />;
    case 'article':
      return <FileTextIcon className={className} aria-hidden="true" />;
    case 'slides':
      return <PresentationIcon className={className} aria-hidden="true" />;
    case 'file':
      return <FileArrowDownIcon className={className} aria-hidden="true" />;
    case 'youtube':
      return <PlayCircleIcon className={className} aria-hidden="true" />;
    case 'link':
      return <ArrowSquareOutIcon className={className} aria-hidden="true" />;
    case 'qcm':
      return <ClipboardTextIcon className={className} aria-hidden="true" />;
  }
};
