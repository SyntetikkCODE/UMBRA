# HEXAGONE 0.27.0 — soirées Discord

## Version publiée le 10 décembre 2026

La liaison Discord se trouve dans Réglages → Mon compte. Un code à usage unique associe les deux comptes ; la dissociation reste accessible au joueur. Les chefs créent leurs compositions dans Discord et les joueurs choisissent leur type et leur rôle. Le bot affecte les places compatibles, puis arrête les écritures à 20 h 30, heure de Paris. Les squads fixes et les temporaires gérées manuellement sont conservées.

## Vérification du 10 décembre 2026

- 238 tests Node réussis ; contrôles publics et des 43 notes de version réussis.
- Parcours complet de liaison réussi sur l'exécutable Windows final, avec un serveur et un profil isolés sur l'écran de droite. Le test ne modifie pas le presse-papiers de l'utilisateur.
- Sources de la liaison et des notes comparées octet pour octet à l'archive applicative ; version et point d'entrée vérifiés dans son manifeste. Configuration et token du bot absents de l'app.
- Manifeste de mise à jour signé avec la clé existante.
- API 0.27.0 vérifiée sur une base isolée, puis activée sans joueur en vocal. Sauvegarde privée préalable dans `/var/backups/hexagone/server-0.27.0-20261210`. Les 47 comptes, 8 squads et l'opération sont conservés ; les secrets de connexion et les squads restent identiques après activation et première liaison. LiveKit n'a pas redémarré.
- Bot invité, rôle exact vérifié et accès au salon quotidien autorisé par l'utilisateur. Premier message publié, conservé sans doublon après redémarrage. Formulaires testés dans Discord ; une liaison et une disponibilité réelles observées. Les brouillons de test n'ont créé aucune squad de production.
- Site et flux de mise à jour activés : manifeste signé, EXE direct, taille et empreinte de téléchargement vérifiés sur les deux domaines ; anciennes pages redirigées, 43 patchnotes disponibles.

Installeur : `HEXAGONE-Setup-0.27.0-win64.exe`, 118 734 415 octets. SHA-256 : `8c5665f99553eb52c0fc32ce359f33511be01aa4956f63d6ca38d79c1d95d985`.

La première soirée complète et les prochains horaires naturels de 10 h et 20 h 30 restent à observer avec les joueurs. Les affectations et ces limites horaires sont couvertes par les tests automatisés. Voir aussi `VALIDATION-DISCORD.md`.
