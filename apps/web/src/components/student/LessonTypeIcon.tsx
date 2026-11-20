'use client';

import React from 'react';
import {
  FileDown,
  FileText,
  PlayCircle,
  Presentation,
} from 'lucide-react';
import type { LessonType } from '@/lib/api';

export const LESSON_TYPE_LABELS: Record<LessonType, string> = {
  video: 'Vidéo',
  article: 'Article',
  slides: 'Diaporama',
  file: 'Support PDF',
};

export const LessonTypeIcon: React.FC<{
  type: LessonType;
  className?: string;
}> = ({ type, className = 'h-4 w-4 shrink-0' }) => {
  switch (type) {
    case 'video':
      return <PlayCircle className={className} strokeWidth={1.75} aria-hidden="true" />;
    case 'article':
      return <FileText className={className} strokeWidth={1.75} aria-hidden="true" />;
    case 'slides':
      return <Presentation className={className} strokeWidth={1.75} aria-hidden="true" />;
    case 'file':
      return <FileDown className={className} strokeWidth={1.75} aria-hidden="true" />;
  }
};
