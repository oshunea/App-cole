# Préparation de l'examen Essentiel (Apex Search), fin février 2027

Données entièrement fictives. Le travail rendu à l'examen doit rester celui de Marc : ces fichiers servent à s'entraîner et à vérifier.

## Contenu
- `generate_candidates.py` puis `candidats_test.csv` : 45 profils Tech, 6 doublons volontaires (orthographe du nom et e-mail différents) et 3 profils proches mais distincts, comme demandé aux étapes 9-10.
- Test `bloc-desktop/test/candidats.test.ts` : les 6 doublons sont tous signalés (3 fusionnés sûrement, 3 envoyés en revue humaine). Un doublon n'est jamais fusionné seul si le nom ET l'e-mail diffèrent.

## À faire par étape (ordre du sujet)
1. Étapes 4-6, Notion : matrice d'éligibilité et ROI, 3 user stories minimum avec critères d'acceptation, flowchart, risques (API, hallucinations, RGPD), espace collaboratif et charte (rôles, nommage, signalement). Évalué directement : l'espace collaboratif et sa charte.
2. Étape 7, Airtable : tables Candidats, Entreprises, Mandats_de_Chasse, Évaluations liées, plus Logs_Messages (Conversation_ID, Role, Content, Timestamp). Justifier le traitement du besoin client (dans Mandats ou table Besoins_Clients). Critère de l'agent unique et non dupliqué.
3. Étapes 9-10 : importer `candidats_test.csv`, interface Airtable avec indicateurs, note de lecture d'une demi-page, table de correspondance des champs et rapport d'import.
4. Étapes 11-15, Make : scénarios avec filtres, actifs et testés.
5. Étapes 17-18, Make : agent avec Context Engineering et knowledge files, outils (interroger le vivier, créer/mettre à jour une fiche, calculer un score, faire avancer le statut, notifier le consultant), sortie JSON stricte, erreurs (Resume/Commit, fallbacks, alertes), secrets et droits par profil, données personnelles (finalité, durée, suppression).
6. Dossier écrit (modèle Google Docs) et soutenance : runbook, vidéos Loom et abonnement de maintenance vont à l'oral.

Les briques `bloc-desktop/src/engine` (JSON strict, traçabilité, rôles) servent de référence pour la logique de l'agent.
