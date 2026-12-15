import { use } from 'react';
import { AnnouncerContext, type Announce } from '@/state/announcer-context.ts';

export function useAnnounce(): Announce {
  const announce = use(AnnouncerContext);
  if (!announce) throw new Error('useAnnounce must be used inside <AnnouncerProvider>');
  return announce;
}
