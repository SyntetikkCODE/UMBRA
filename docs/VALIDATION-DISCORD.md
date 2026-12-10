# Bot Discord — préparation du 10 décembre 2026

## Vérifié

- Suite Node : 236 tests réussis, dont 20 tests de répartition et 11 tests d'intégration.
- Parcours Electron isolé sur l'écran de droite : génération du code, copie de la commande sans changer le presse-papiers de l'utilisateur, association vérifiée, affichage du compte lié et dissociation.
- Codes hachés à usage unique, expiration de dix minutes, liaison unique entre comptes et absence de compte fictif dans HEXAGONE.
- Inscriptions en attente, éditeur de squad du chef avec postes répétés, affectation réelle dans une API de test et conservation des fixes, affectations manuelles et identifiants existants.
- Verrouillage de 20 h 30 vérifié dans la transaction, ainsi que l'interdiction de retirer des membres d'une squad dont le vocal est occupé.
- API du bot inaccessible avec un jeton utilisateur ou via les en-têtes du proxy public ; interactions HTTP signées, altération rejetée et réponse envoyée avant une tâche lente.
- Contrôles de l'arbre public et des 42 notes de version réussis.

## VPS

Service séparé `hexagone-discord`, une instance PM2, écoute sur `127.0.0.1:8791`. Le point HTTPS `/discord/interactions` est installé ; une requête non signée reçoit HTTP 401. Discord a validé son PING signé et l'URL est enregistrée dans le portail. Nginx a été validé puis rechargé. Configuration et token hors du dépôt, fichiers en mode 600 ; données en mode 700.

Le service reste en préparation (`ready: false`, `enabled: false`, `dailyEnabled: false`). Le token est installé dans le fichier privé ; son identité est vérifiée par l'API officielle Discord. Le bot n'est pas encore invité sur le serveur. Aucun message Discord ni synchronisation de squads de production n'a été exécuté. L'API et le client publiés sont toujours en 0.26.0. Le serveur LiveKit n'a pas été redémarré.

## À valider après configuration

- Token, invitation sur le serveur et permissions minimales du salon ; vérification du rôle exact.
- Déploiement de l'API et du client contenant la liaison de compte.
- Parcours réel avec un chef et un joueur dans un salon de test, modification et retrait, redémarrage sans doublon et vérification du prochain passage à 20 h 30.
- Activation du message quotidien à 10 h, heure de Paris, seulement après ces essais.
