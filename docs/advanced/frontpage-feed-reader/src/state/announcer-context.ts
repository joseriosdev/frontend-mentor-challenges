import { createContext } from 'react';

export type Announce = (message: string, options?: { assertive?: boolean }) => void;

export const AnnouncerContext = createContext<Announce | null>(null);
