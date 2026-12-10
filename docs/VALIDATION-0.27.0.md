# HEXAGONE 0.27.0 — soirées Discord

## Version préparée, non publiée

La liaison Discord se trouve dans Réglages → Mon compte. Un code à usage unique associe les deux comptes ; la dissociation reste accessible au joueur. Les chefs créent leurs compositions dans Discord et les joueurs choisissent leur type et leur rôle. Le bot affecte les places compatibles, puis arrête les écritures à 20 h 30, heure de Paris. Les squads fixes et les temporaires gérées manuellement sont conservées.

## Vérification du 10 décembre 2026

- 236 tests Node réussis ; contrôles publics et des 43 notes de version réussis.
- Parcours complet de liaison réussi sur l'exécutable Windows final, avec un serveur et un profil isolés sur l'écran de droite. Le test ne modifie pas le presse-papiers de l'utilisateur.
- Sources de la liaison et des notes comparées octet pour octet à l'archive applicative ; version et point d'entrée vérifiés dans son manifeste. Configuration et token du bot absents de l'app.
- Manifeste de mise à jour signé avec la clé existante.
- API 0.27.0 installée dans un répertoire séparé sur le VPS et vérifiée sur un port et une base isolés : santé et accès privé du bot réussis. L'API 0.26.0 de production reste active.
- Token du bot vérifié avec Discord et stocké dans un fichier privé sur le VPS. Point d'interaction HTTPS validé par le portail Discord. Aucune invitation, publication quotidienne ni écriture de squad en production à ce stade.

Restent l'invitation sur le serveur, la vérification du rôle et des permissions, les essais Discord, puis l'activation coordonnée de l'API, du client et du message quotidien. Voir aussi `VALIDATION-DISCORD.md` pour les limites de validation.
