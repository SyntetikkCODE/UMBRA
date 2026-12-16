# HEXAGONE 0.32 — plusieurs adjoints

Livraison du 16 décembre 2026 : client/API 0.32.1, bot/tableau de bord 0.6.3. Les notes joueurs restent regroupées sous 0.32.0 ; la révision 0.32.1 renforce uniquement la validation des imports.

## Comportement

Une squad fixe ou temporaire peut nommer plusieurs membres adjoints. Dans l’app : Mon escouade → Gérer sur le membre → Nommer adjoint. Refaire la même action permet de retirer ce seul rôle. Sur le tableau de bord admin : cases à cocher sous Adjoints. Chaque adjoint conserve son poste et affiche son badge.

Tous les adjoints ont accès aux communications leaders et peuvent rassembler leur squad dans le briefing de son opération. La gestion des escouades conserve ses droits existants : chef, admin et créateur de temporaire. Un adjoint ne devient pas gestionnaire de squad du seul fait de cette nomination.

## Données et compatibilité

`deputyIds` contient les identifiants uniques de membres, hors chef ; au maximum 15. `deputyId` conserve le premier identifiant pour les anciens clients. Les adjoints existants migrent sans réaffectation. Un retrait, départ, changement de poste, transfert de commandement ou suppression de compte conserve les autres adjoints. Les doublons, valeurs nulles, joueurs absents et chef sont refusés à l’import.

L’empreinte des squads du bot ignore le nouveau tableau lorsqu’il ne contient qu’un adjoint ou aucun, pour préserver les empreintes antérieures. Les changements manuels de commandement protègent toujours la squad du planificateur.

## Vérification

- `npm test` : 312 tests réussis, dont nominations multiples, droits de briefing/radio, migrations, import invalide, retrait individuel, promotion et conservation après déplacements web dans les deux catégories de squads.
- `node tests/multiple-deputies-ui.mjs` : essai Electron sur l’écran de droite, deux nominations, deux badges, noms et retrait individuel. Réussi depuis les sources et depuis l’exécutable Windows distribué.
- `node tests/multiple-deputies-dashboard-ui.mjs` : Chrome sans fenêtre, cases multiples, badges, retrait ciblé et rechargement conservant les choix.
- `npm run check:notes`, `npm run check:public`, `git diff --check`.
- Pas d’essai vocal humain multi-utilisateur ; droits contrôlés par les tests du modèle et la suite serveur existante.

## Publication

Les précontrôles en lecture seule ont validé les données et le statut des squads du bot avant activation. Sauvegardes privées sur le VPS avant redémarrage. Vérification des identifiants de messages quotidiens et des inscriptions, des comptes, affectations et opérations. Aucun participant vocal au moment de l’activation ; LiveKit non redémarré.

Site, installeur EXE, notes et flux de mise à jour publiés. Le manifeste est signé avec la clé de mise à jour existante ; cela ne constitue pas une signature Authenticode de l’installeur. Les flux HEXAGONE et du domaine historique sont vérifiés avec la clé publique des clients antérieurs, ainsi que l’empreinte et la taille de l’installeur. Les versions déjà publiées restent conservées.
