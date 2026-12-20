# Bloc & Cie – logiciel Windows (étape 2)

Appli de bureau Tauri 2 + React/TypeScript : suivi des nouveaux abonnés d'une salle d'escalade.

## Architecture (modulaire)

| Dossier | Rôle |
|---|---|
| `src/domain` | Règles métier pures (statuts, rétention), testées. |
| `src/data` | Interface `Repository` + dépôt mémoire (navigateur/démo) + dépôt Tauri (base réelle). Point d'entrée unique, à réutiliser pour les outils de Claude (étape 4) et la synchro Azure (étape 5). |
| `src/modules` | Un module par fonctionnalité, déclaré dans `registry.ts` (PDF, notes vocales, panneau Claude à venir). |
| `src/theme` | Thème sombre (défaut), clair, système. |
| `src-tauri` | Rust : base SQLite chiffrée SQLCipher, clé dans le coffre Windows (Credential Manager). |

Règle projet : la seule base en ligne autorisée est Microsoft Azure.

## Commandes

```bash
npm install
npm test            # règles métier
npm run dev         # aperçu navigateur avec données de démo
npm run tauri dev   # appli native (Rust + prérequis Tauri/Windows)
npm run tauri build # installeur .exe (NSIS) – à lancer sous Windows
```

## État

Vérifié : tests des règles métier, build de l'interface. **Non vérifié** : la partie Rust (`src-tauri`) n'a pas été compilée ni exécutée ; l'installeur Windows reste à construire et tester sur une machine Windows.
