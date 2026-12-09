# HEXAGONE 0.24.0 — validation du 9 décembre 2026

## Gestion des squads et des comptes

- Deux types à la création : fixe (structure et affectations réservées aux admins) et temporaire. Un joueur déjà affecté peut préparer une temporaire sans quitter sa squad ; son créateur peut la modifier.
- Un adjoint peut rassembler sa squad au briefing et la faire revenir, sans obtenir le droit de changer son opération.
- Réglages → Membres reste réservé aux admins. La recherche ignore la casse et les accents. La suppression d'un autre compte efface ses identifiants et codes de réinitialisation, ferme ses sessions, libère ses postes et conserve les messages historiques sous « Ancien membre ». La suppression de son propre compte est bloquée.
- L'affectation propose une liste alphabétique avec recherche. L'icône Breacher est le fichier fourni par l'utilisateur, chargé localement, sans modification des autres rôles.
- L'utilisateur a demandé de supprimer toutes les squads existantes pour les recréer. Cette remise à zéro conserve comptes, opérations et historique textuel.

## Chat

Le champ visible est vidé après confirmation d'envoi ; une erreur conserve le brouillon. Une ouverture explicite de salon va aux derniers messages, tandis qu'une actualisation en arrière-plan conserve la position de lecture.

## Déconnexions autour des briefings

Les journaux LiveKit de production du 8 décembre à 18 h au 9 décembre à 1 h montrent 530 départs avec `SERVICE_REQUEST_DELETE_ROOM`, 79 avec `SERVICE_REQUEST_REMOVE_PARTICIPANT`, contre 8 avec `PEER_CONNECTION_DISCONNECTED`. Le code utilisait le contenu de la liste des joueurs autorisés dans le nom des salles : l'arrivée d'une squad changeait donc la salle pour tous. Des réconciliations concurrentes pouvaient ensuite supprimer une salle encore utilisée.

La nouvelle gestion conserve le nom des salles lors des ajouts de droits, sérialise la réconciliation et laisse LiveKit fermer les salles vides. Les retraits de droits continuent à changer la salle : les jetons déjà émis ne sont pas invalidés par une simple exclusion sur LiveKit auto-hébergé. Les requêtes de synchronisation du client sont regroupées ; une erreur transitoire de plan vocal conserve les connexions et le micro encore valides et déclenche une nouvelle tentative.

Références : [jetons LiveKit](https://docs.livekit.io/frontends/reference/tokens-grants/), [gestion des participants](https://docs.livekit.io/intro/basics/rooms-participants-tracks/participants/).

## Vérifications

- 192 tests automatisés réussis, dont permissions fixe/temporaire, adjoints, suppression durable, invalidation de session, préservation des comptes et des opérations, recherche française et révocation des droits vocaux.
- Essais Electron isolés sur l'écran de droite, avec trois clients et un serveur LiveKit local : recherche et tri des affectations, recherche admin, création, droits et suppression ; icône Breacher chargée ; chat après succès/erreur et positions de lecture.
- Une deuxième squad rejoint le briefing sans modifier le SID des participants déjà présents ni leur flux micro, et sans événement de déconnexion.
- Deux erreurs de plan vocal injectées sont récupérées sans couper la salle principale. Un lot de 35 demandes de synchronisation ne produit qu'une requête de plan.
- Régression des menus d'affectation pendant la parole, ping, overlay et fermeture du briefing vide ; régression des salons textuels.
- Une simulation sur copie des données de production conserve intégralement les 46 comptes, l'opération et les 21 messages, et retire uniquement les 5 squads.
- Le scénario complet à trois clients passe également avec l'exécutable Windows final. Les 155 fichiers applicatifs de l'archive correspondent aux sources ; les données et outils de test en sont exclus. Les manifestes de mise à jour sont signés avec la clé Ed25519 déjà utilisée par les anciens clients.

Les essais contrôlés établissent la correction du cas reproduit. La prochaine séance de briefing avec les joueurs reste une vérification complémentaire en conditions réelles ; ces changements ne garantissent pas l'absence de toute coupure réseau.

## Publication

Aucun certificat Authenticode n'a été ajouté et aucune soumission au Microsoft Store n'a été effectuée dans cette version.

Installeur préparé : `HEXAGONE-Setup-0.24.0-win64.exe`, 118 730 572 octets, SHA-256 `c1c2c74ab562db3ec56218c8a7247379582a2f7e05351f5a0038e427e20a3d0a`.

- Publication effective le 9 décembre 2026 : site et flux de mise à jour en 0.24.0, 40 entrées de patchnotes. Le manifeste signé correspond au fichier construit et le téléchargement partiel de l'EXE renvoie sa taille et son en-tête attendus.
- Accès direct vérifié sur le nouveau domaine et les anciens chemins de mise à jour, sans redirection des manifestes ni des exécutables. Les pages publiques de l'ancien domaine redirigent vers HEXAGONE en conservant le chemin et la requête.
- API 0.24.0 vérifiée sur les deux URL publiques. Seul `umbra-api` a été redémarré (PID 3315683) ; LiveKit conserve son PID 2053231. Le garde-fou de déploiement a confirmé l'absence de joueurs en vocal avant le redémarrage.
- Sauvegarde privée préalable dans `/var/backups/hexagone/server-0.24.0-20261209`. Les 5 squads ont été retirées comme demandé. La comparaison et la réouverture des données confirment 46 comptes inchangés, 0 squad, 1 opération et 21 messages conservés.
- Sources publiées dans `355a28d`. Copie privée synchronisée avec sauvegarde des anciennes sources, sans remplacer sa configuration ni ses données.
