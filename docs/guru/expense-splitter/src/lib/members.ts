import type { Group, Member } from './domain/types';

const UNKNOWN: Member = { id: '', name: 'Unknown member', color: '#94A3B8', isSelf: false };

/** Never fails: a row must still render if a member is missing from the data */
export const memberOf = (group: Group, id: string): Member =>
  group.members.find((member) => member.id === id) ?? UNKNOWN;

/** "you" in sentences about the visitor, the name for everyone else */
export const nameOf = (member: Member, you = 'you'): string => (member.isSelf ? you : member.name);
