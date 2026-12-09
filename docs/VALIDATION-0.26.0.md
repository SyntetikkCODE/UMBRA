# HEXAGONE 0.26.0 — double affectation

## Comportement

Un joueur peut occuper une place dans une squad fixe et une place dans une temporaire. Deux places du même type restent interdites, y compris via une affectation admin ou un changement du type d'une squad. Les squads historiques sans type sont considérées comme temporaires. Les affectations et modifications des squads fixes restent réservées aux admins.

« Ma squad » propose deux boutons lorsque le joueur appartient aux deux types. Le choix est mémorisé par compte et serveur. Les deux salons textuels sont accessibles. Les membres peuvent rejoindre l'un ou l'autre vocal ; le client maintient une seule connexion vocale principale. Le canal Opération suit la squad choisie. Les visites des autres squads restent réservées aux admins.

Les boutons d'opération portent explicitement l'identifiant de la squad concernée. Un rassemblement au briefing sélectionne cette squad pour ses membres, même lorsqu'ils parlaient dans leur autre squad. Les compteurs et listes de joueurs attendus dédupliquent les joueurs appartenant aux deux squads d'une même opération. Quitter une temporaire conserve l'affectation fixe et rétablit son accès vocal ; le salon textuel temporaire cesse d'être accessible.

Les trois pictogrammes de squad concernés réutilisent directement les SVG des rôles Pilote, Driver et Builders, sans recopier leur géométrie. Les identifiants stockés et l'insigne d'adjoint sont conservés. À la demande de l'utilisateur, ce changement visuel n'apparaît pas dans les patchnotes. La version 0.25.1 préparée en cours de travail n'a pas été publiée : la livraison finale est 0.26.0, dont les notes annoncent uniquement la double affectation.

## Vérification

- 205 tests automatisés réussis. Nouveaux cas : limite par type, droits des fixes, affectation admin, conversion conflictuelle atomique, accès aux deux chats sans accès aux autres, choix de vocal et de radio Opération, briefing des deux appartenances, suppression d'un compte dans les deux squads, persistance après réouverture et nouvelle connexion.
- Deux clients Electron réels avec LiveKit local et profils isolés sur l'écran de droite, puis le même scénario sur l'exécutable Windows final : rejoindre une temporaire en conservant la fixe ; choisir la page et vérifier ses droits ; accéder aux deux chats ; changer de vocal et d'opération ; refus d'un vocal étranger ; rassemblements des deux squads ; retour à la fixe en quittant la temporaire et retrait du seul accès textuel correspondant.
- Le serveur LiveKit local confirme une seule salle principale contenant le joueur après son changement de vocal. Le SID de l'autre participant reste identique lors du changement de squad et lors du passage dans un autre briefing.
- La régression à trois clients passe aussi sur l'exécutable final : gestion et recherche admin, icône Breacher, permissions, briefing adjoint, arrivées sans coupure des joueurs déjà présents, récupération de deux erreurs de plan vocal, regroupement des 35 synchronisations en une requête, chat et invalidation des comptes supprimés.
- Comparaison exacte des SVG de squad avec leurs SVG de rôles ; interface « Ma squad » inspectée visuellement. Les 157 fichiers applicatifs de l'archive correspondent aux sources. Contrôles publics et des 42 patchnotes réussis.

Les clients doivent être mis à jour en 0.26.0 pour gérer les doubles affectations. L'ancien validateur ne reconnaît pas ces nouvelles compositions ; un retour vers une ancienne API nécessiterait des données compatibles. Les données existantes ne demandent aucune conversion à la publication.

## Distribution

`HEXAGONE-Setup-0.26.0-win64.exe` : 118 733 950 octets. SHA-256 : `625cd3ec89ac22ad3ffe6d8aa1edf61d3d0989c5b863af11571e5815427cc21e`.

Signature Ed25519 des mises à jour conservée. Aucun certificat Authenticode ajouté, aucune soumission au Store.

## Publication vérifiée le 9 décembre 2026

- Site et flux de mise à jour activés en 0.26.0. Les deux domaines servent directement le manifeste signé et le même EXE. Signature, taille, en-tête d'exécutable, lien de téléchargement, somme affichée sur le site et 42 patchnotes vérifiés.
- API 0.26.0 vérifiée sur l'adresse actuelle et l'ancienne. Seule l'API a redémarré (PID 3320463), après confirmation de l'absence de joueur en vocal ; LiveKit conserve son PID 2053231.
- Sauvegarde privée préalable dans `/var/backups/hexagone/server-0.26.0-20261209`. Fichier des comptes inchangé octet pour octet après redémarrage : 47 comptes et 6 squads conservés. Réouverture confirmant aussi 21 messages et aucune opération au moment de ce déploiement.
- Sources publiées dans `1db0e56`. Copie privée synchronisée avec sauvegarde des anciennes sources, configuration et données conservées.
