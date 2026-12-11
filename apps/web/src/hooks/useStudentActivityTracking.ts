'use client';

import { useEffect } from 'react';
import { recordStudentActivity } from '@/lib/api/studentActivity';

export function useStudentActivityTracking(studentId: string | null): void {
  useEffect(() => {
    if (!studentId) return;

    let activeSince = document.visibilityState === 'visible' ? Date.now() : null;
    let trackingFailed = false;

    const flushActivity = () => {
      if (trackingFailed) return;

      const now = Date.now();
      if (activeSince === null) {
        if (document.visibilityState === 'visible') activeSince = now;
        return;
      }

      const activeSeconds = Math.floor((now - activeSince) / 1000);
      activeSince = document.visibilityState === 'visible' ? now : null;
      if (activeSeconds <= 0) return;

      try {
        recordStudentActivity(studentId, activeSeconds);
      } catch (error) {
        trackingFailed = true;
        console.error('Unable to record student platform activity.', error);
      }
    };

    const interval = window.setInterval(flushActivity, 15_000);
    document.addEventListener('visibilitychange', flushActivity);
    window.addEventListener('pagehide', flushActivity);

    return () => {
      window.clearInterval(interval);
      document.removeEventListener('visibilitychange', flushActivity);
      window.removeEventListener('pagehide', flushActivity);
      flushActivity();
    };
  }, [studentId]);
}
