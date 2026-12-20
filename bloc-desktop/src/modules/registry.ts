import type { ComponentType } from 'react';
import type { Repository } from '../data/repository';
import { MembersModule } from './MembersModule';

/**
 * Chaque fonctionnalité est un module. Pour en ajouter un (PDF, notes vocales,
 * panneau Claude…), créer le composant puis l'ajouter à cette liste.
 */
export interface AppModule {
  id: string;
  title: string;
  Component: ComponentType<{ repo: Repository }>;
}

export const modules: AppModule[] = [
  { id: 'members', title: 'Abonnés', Component: MembersModule },
];
