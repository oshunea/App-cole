# Azure (préparé, non déployé)

Aucune ressource Azure n'est créée par ce dépôt. Règle projet : Azure est la seule base en ligne.

- `api-proxy/` : Azure Function qui relaie les demandes de l'appli à l'API Claude, pour que la clé reste côté serveur.

## Prévu (étape 5, à valider avant tout déploiement payant)
- Azure Database for PostgreSQL (synchronisation avec la base locale chiffrée)
- Azure Blob Storage (PDF) + index de recherche dans la base
- Microsoft Entra ID (connexion), Key Vault (clé API)
