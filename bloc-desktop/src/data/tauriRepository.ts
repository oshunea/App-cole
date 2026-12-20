import { invoke } from '@tauri-apps/api/core';
import type { Member, Visit } from '../domain/types';
import type { Repository } from './repository';

/** Dépôt réel : appelle les commandes Rust (base SQLite chiffrée avec SQLCipher). */
export class TauriRepository implements Repository {
  listMembers() { return invoke<Member[]>('list_members'); }
  listVisits() { return invoke<Visit[]>('list_visits'); }
  addMember(name: string, site: string) { return invoke<Member>('add_member', { name, site }); }
  addVisit(memberId: string) { return invoke<Visit>('add_visit', { memberId }); }
}

export const insideTauri = () => '__TAURI_INTERNALS__' in window;
