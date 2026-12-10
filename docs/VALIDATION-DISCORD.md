# Bot Discord — préparation du 10 décembre 2026

## Vérifié

- Suite Node : 238 tests réussis, dont 20 tests de répartition et 13 tests d'intégration.
- Parcours Electron isolé sur l'écran de droite : génération du code, copie de la commande sans changer le presse-papiers de l'utilisateur, association vérifiée, affichage du compte lié et dissociation.
- Codes hachés à usage unique, expiration de dix minutes, liaison unique entre comptes et absence de compte fictif dans HEXAGONE.
- Inscriptions en attente, éditeur de squad du chef avec postes répétés, affectation réelle dans une API de test et conservation des fixes, affectations manuelles et identifiants existants.
- Verrouillage de 20 h 30 vérifié dans la transaction, ainsi que l'interdiction de retirer des membres d'une squad dont le vocal est occupé.
- API du bot inaccessible avec un jeton utilisateur ou via les en-têtes du proxy public ; interactions HTTP signées, altération rejetée et réponse envoyée avant une tâche lente.
- Contrôles de l'arbre public et des 43 notes de version réussis.

## VPS

Service séparé `hexagone-discord`, une instance PM2, écoute sur `127.0.0.1:8791`. Le point HTTPS `/discord/interactions` est installé ; une requête non signée reçoit HTTP 401. Discord a validé son PING signé et l'URL est enregistrée dans le portail. Nginx a été validé puis rechargé. Configuration et token hors du dépôt, fichiers en mode 600 ; données en mode 700.

Le service est activé (`ready: true`, `enabled: true`, `dailyEnabled: true`). Le token est installé dans le fichier privé ; son identité et le rôle exact sont vérifiés avec Discord. L'utilisateur a invité le bot, puis autorisé l'ajout de « Voir le salon » uniquement dans le salon quotidien. Les autres permissions étaient déjà présentes. Aucune permission Administrateur n'a été ajoutée.

Le premier message a été publié à l'activation, après 10 h. Le même identifiant de message est conservé après les redémarrages de vérification : un seul message quotidien. Les cinq commandes sont enregistrées dans la guilde. Les formulaires de disponibilité et de liaison, l'accès du chef, la conservation de la sélection et l'annulation du brouillon ont été vérifiés dans Discord, sans créer de squad de test en production. Une vraie liaison de compte et une inscription ont ensuite été observées.

Le client, le site et l'API 0.27.0 sont publiés. Les secrets, 47 comptes, 8 squads et l'opération existante sont conservés ; la comparaison finale confirme que les identifiants de connexion et les squads sont inchangés. LiveKit conserve son PID 2053231.

## Validation restante en usage réel

- Première soirée complète : création d'une squad par un chef lié, affectation des inscrits, modifications et retraits avec plusieurs joueurs.
- Premier passage naturel à 20 h 30 et publication du lendemain à 10 h. Les changements de fuseau et le verrouillage transactionnel passent les tests automatisés ; ces horaires n'ont pas encore été observés en production.
