# Bot Discord 0.2.2 — visibilité des squads modifiées dans l'app

Publié le 10 décembre 2026 après le retour sur FOB et GPAS.

## Cause

L'ajout manuel d'un joueur à une squad du bot modifie son empreinte. La protection du staff l'exclut alors du plan modifiable automatiquement. Le panneau affichait uniquement ce plan : la squad disparaissait de Discord et ses inscrits étaient classés en attente, alors qu'ils conservaient leurs places dans HEXAGONE.

L'inscription de GPAS était distincte : type INFANTERIE, poste Recon, avec seulement des postes Entry Frag libres dans la composition. Le refus d'affectation respectait donc le rôle demandé. Aucune conversion de poste ou modification de son choix n'a été effectuée sans clarification.

## Correction

L'API privée fournit une vue de lecture des squads temporaires suivies pour la soirée et de leurs membres réels. Le rendu utilise cette vue sans remplacer le plan d'écriture. Les ajouts manuels, même sans liaison Discord, sont visibles avec leur profil HEXAGONE ; les inscrits déjà placés sont retirés de l'attente. La protection des écritures demeure active. Le badge chef suit le chef réel, quel que soit son emplacement dans les slots.

Le panneau indique aussi le rôle manquant pour les demandes sans poste compatible.

## Vérification

- 251 tests passent. Nouveau scénario : modification manuelle, maintien du blocage d'écriture, affichage de la squad et de ses membres malgré l'absence du plan automatique, absence de fausse attente et visibilité d'un joueur sans liaison Discord.
- API livrée dans `/opt/umbra/releases/0.28.0-discord-022`, bot dans `/opt/hexagone-discord/releases/0.2.2-20261210`. Sauvegardes privées préalables des comptes, du chat et des disponibilités. API redémarrée sans joueur en vocal ; fichier des comptes conservé. Aucun redémarrage de LiveKit.
- Contrôle direct du message Discord : FOB visible à 6/8, Idrahok présent, Syntetikk, Teramage, Psychotek, NekoTracker et FranFran57 absents de l'attente. Deux inscrits restent en attente au moment du contrôle ; GPAS porte la raison « aucun poste Recon libre ».
- Le passage réel de 20 h 30 a créé `OP 10/12/2026 21:00` avec trois squads. Aucun briefing déclenché. Les versions Windows et API affichées restent en 0.28.0.
