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

## Claude dans l'appli (étapes 3 et 4)

`src/claude` : boucle d'agent (API Messages d'Anthropic) avec des outils déclarés dans `tools.ts`. Les outils de lecture s'exécutent seuls ; les outils d'écriture (`write: true`) attendent la validation de l'utilisateur et sont journalisés. L'appli parle à un proxy Azure (`../azure/api-proxy`), jamais directement à l'API : définir `VITE_ASSISTANT_URL` une fois le proxy déployé. Sans cette variable, un faux Claude de démonstration répond.

## Moteur commun (`src/engine`)

Briques réutilisables par les deux sujets d'examen Cube (Apex Search, Ferolux) : `trace.ts` (décisions de l'agent, décision humaine, taux de modification, jetons), `roles.ts` (droits, validation des cas sensibles), `dedupe.ts` (import, fusion, cas à revoir, rapport), `jsonContract.ts` (sortie JSON stricte, détection d'injection de prompt).

## Commandes

```bash
npm install
npm test            # règles métier
npm run dev         # aperçu navigateur avec données de démo
npm run tauri dev   # appli native (Rust + prérequis Tauri/Windows)
npm run tauri build # installeur .exe (NSIS) – à lancer sous Windows
```

## État

Vérifié : 10 tests (règles métier, boucle d'agent avec validation, moteur commun), build de l'interface. Le proxy Azure n'a été ni compilé ni déployé ; le vrai Claude n'a jamais été appelé. **Non vérifié** : la partie Rust (`src-tauri`) n'a pas été compilée ni exécutée ; l'installeur Windows reste à construire et tester sur une machine Windows.
