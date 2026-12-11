# HEXAGONE 0.30.0 — radio personnelle et réglages

## Utilisation

Radio rassemble les trois touches existantes (Push To Talk, Leaders et Opération) et les liaisons personnelles. Chaque liaison conserve son nom et sa touche clavier, souris ou manette ; le joueur choisit une ou plusieurs escouades destinataires. Il peut créer autant de liaisons que de touches distinctes disponibles, sans la limite de 20 des raccourcis d'actions. Les conflits entre toutes les catégories sont refusés, y compris les alias Windows de la touche ².

Les destinataires suivent les joueurs connectés dans le vocal de la squad choisie, y compris lors de son briefing. Un joueur inscrit à plusieurs squads écoute la radio de son vocal actuel. Les visiteurs autorisés présents dans ce vocal l'entendent aussi. Une squad supprimée reste signalée comme indisponible ; sa touche est conservée jusqu'au choix d'une nouvelle squad. La configuration reste locale au PC, comme les autres raccourcis.

Chaque squad dispose d'un circuit de réception distinct du vocal principal. Un émetteur extérieur reçoit un jeton de publication audio seule, sans droit de s'abonner aux voix du circuit. La voix personnelle ne part pas sur le vocal principal ou les autres squads. Deux squads rassemblées dans le même briefing restent séparées pour les appels ciblés. Maintenir plusieurs liaisons cumule leurs destinataires sans doublon. Les touches Opération puis Leaders conservent leur priorité ; micro coupé, casque coupé et capture d'un raccourci suspendent la transmission.

Le changement de cibles ouvre ou ferme seulement les circuits concernés. Les sessions du vocal principal restent inchangées. Les chambres de réception changent lors d'une révocation d'accès, comme les vocaux existants ; le départ d'un invité déplacé révoque aussi son accès radio. Activité, volume individuel, volume radio, répartition dans le casque et overlay prennent en compte ces voix. L'overlay affiche le label Radio et sélectionne la destination réellement audible d'un appel à plusieurs squads.

Les réglages ont une navigation par catégories : Voix, Transmission & écoute, Caméra & partage, Sons & notifications, Diagnostic vocal, Overlay en jeu et Raccourcis d'actions, puis compte et application. La gestion des membres reste dans les réglages et réservée aux admins. Les anciens raccourcis et réglages sont conservés. Le bouton de découverte de l'overlay ouvre sa nouvelle page.

## Vérification

- 265 tests automatisés réussis. Nouveaux contrôles : plus de 20 liaisons personnelles, conflits entre catégories, configuration sans destination, boutons et relâchement dans le hook global, autorisations microphone seulement et sans abonnement pour un émetteur extérieur, séparation en briefing, révocation d'un membre ou invité, overlay d'un appel multiple, navigation et protection de la gestion des membres.
- Parcours avec quatre clients Electron, profils isolés et écran de droite, répété sur l'exécutable Windows final : création par un simple membre, touche pour une squad puis deux squads, audio reçu uniquement par les destinataires, silence ailleurs et après relâchement, appels depuis l'app masquée. Les événements clavier sont injectés dans le hook global de l'application de test, sans envoyer de frappes au bureau Windows.
- Même parcours : deux squads regroupées dans un seul briefing, appel entendu par la seule squad ciblée ; réaffectation d'une touche sans changer les sessions principales ; suppression puis recréation d'une squad avec nouvel identifiant, conservation et réutilisation de la touche existante. Rechargement des liaisons depuis le stockage local vérifié.
- Tous les onglets des réglages visités ; overlay, vidéo et notifications absents de la page Voix, touches de communication absentes des raccourcis d'actions, onglet Membres absent pour un non-admin. Captures relues.
- Régression manette à trois clients, en source et sur l'exécutable final : capture des trois communications maintenant dans Radio, actions personnalisées dans les réglages, maintien et relâchement en arrière-plan avec réception audio réelle. L'entrée manette physique est simulée dans ces tests, comme en 0.29.0.
- Archive applicative comparée aux sources modifiées, CSS et notes ; manuel distribué et helper natif vérifiés. Contrôles publics et cohérence des 46 notes réussis.

Traces : `artifacts/radio-all-results.txt`, `artifacts/personal-radio-vZxEIm`, `artifacts/personal-radio-9Wjzha`, `artifacts/gamepad-H9FPSU`, `artifacts/gamepad-Md9lP4`, `artifacts/release-0300.json`.

## Livraison

Le client et l'API passent en 0.30.0. Les données de comptes, squads, opérations et discussions ne nécessitent aucune migration. Le bot Discord 0.2.2 reste inchangé. LiveKit ne nécessite pas de redémarrage.

Installeur : `HEXAGONE-Setup-0.30.0-win64.exe`, 118 742 711 octets. SHA-256 : `dcc17294dc6f944ce55cb3e9c4feab595d9fcd61d76228f7a7ef8bcf647f3d99`.

Les appels multiples ont été vérifiés à quatre clients. La charge d'une soirée complète de plus de 40 joueurs n'a pas été mesurée dans cette validation.

## Publication du 11 décembre 2026

API activée après vérification de zéro joueur en vocal. Sauvegarde privée dans `/var/backups/hexagone/server-0.30.0-20261211` ; fichiers de comptes et de discussions inchangés pendant le redémarrage. Les 49 comptes, 7 squads et 0 opération présents sont conservés. Le bot reste sur 0.2.2 et répond prêt ; LiveKit conserve son PID 2053231.

Installeur et site publiés. Les deux flux de mise à jour, les signatures de manifeste, les EXE directs, les redirections historiques, l'empreinte affichée et les 46 notes ont été vérifiés. Les sources sont publiées sur GitHub.
