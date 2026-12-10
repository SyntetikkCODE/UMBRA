# Bot Discord 0.2.1 — attente et opération du soir

Déployé le 10 décembre 2026, avec une mise à jour de l'API. Le client Windows reste en 0.28.0 ; aucun nouvel installeur nécessaire.

## Attente et affectations

Les inscrits sans affectation confirmée apparaissent en premier dans le panneau, avec type et rôle. La liste ne déduit pas la présence d'un joueur d'un plan seulement proposé : seule l'affectation confirmée par HEXAGONE le retire de l'attente. Les cas « déjà dans une temporaire », « compte à lier » et « après 20 h 30 » sont distingués. Les listes longues restent complètes et respectent les limites Discord.

L'affectation automatique des inscriptions antérieures existait déjà. Elle est vérifiée avec des inscriptions avant toute squad, la création d'une squad incompatible, puis d'une squad compatible, et l'ajout ultérieur d'un poste demandé. Les joueurs compatibles déjà affectés conservent leurs identifiants de slots et leur squad.

## Opération à 20 h 30

Une route privée distincte finalise la soirée. Elle vérifie la date et l'heure de Paris dans la transaction, puis s'appuie exclusivement sur les squads suivies par l'API. Elle ne modifie aucun poste ni joueur. Les temporaires occupées encore présentes et sans autre opération rejoignent une opération de type Match, phase Préparation, nommée `OP JJ/MM/AAAA 21:00` et dont l'horaire est `JJJJ-MM-JJT21:00`, dans le format local Paris utilisé par l'app.

Une référence persistante empêche les doublons, y compris si la réponse API est perdue, après réouverture des comptes ou si un admin supprime l'opération. Une soirée sans squad disponible ne crée pas d'opération vide. Les autres opérations restent inchangées ; aucun rassemblement au briefing n'est lancé. Le service vérifie l'échéance toutes les trente secondes et rattrape une finalisation manquée lors d'un redémarrage le même soir.

## Vérification et déploiement

- 250 tests réussis, dont affichage et pagination de l'attente, affectations aux nouvelles compositions, refus avant l'heure limite, horaire de 21 h, préservation des comptes et des joueurs, absence de briefing automatique, idempotence après réouverture et respect d'une opération manuelle.
- API activée depuis `/opt/umbra/releases/0.28.0-discord-021`, sans joueur en vocal. Sauvegarde privée dans `/var/backups/hexagone/server-discord-021-20261210`. Les 47 comptes et 8 squads présents à cet instant sont conservés, ainsi que les discussions ; fichier des comptes inchangé pendant le redémarrage.
- Bot activé depuis `/opt/hexagone-discord/releases/0.2.1-20261210`. Sauvegarde privée préalable de sa configuration et des disponibilités dans `/var/backups/hexagone/discord-0.2.1-20261210`.
- Contrôle direct auprès de Discord : premier champ `EN ATTENTE · 5`, cinq joueurs affectés dans deux squads au moment du contrôle. La route de finalisation refuse encore un appel avant 20 h 30. Aucune opération créée prématurément. Les mises à jour du panneau restent silencieuses.
- LiveKit conserve son PID 2053231. Le client Windows et son flux de téléchargement restent en 0.28.0.

Le passage naturel à 20 h 30 n'avait pas encore eu lieu au moment de ce contrôle. La création réelle de l'opération du soir reste donc à observer ; les contrôles horaires et le parcours de finalisation sont testés avec une horloge isolée.
