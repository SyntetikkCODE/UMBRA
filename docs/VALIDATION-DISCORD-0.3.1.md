# Bot Discord 0.3.1 — nettoyage quotidien

Juste avant le nouveau message de 10 h (Paris), le bot appelle une transaction de nettoyage dans HEXAGONE. Toutes les anciennes squads temporaires sont supprimées, y compris les squads créées dans l'app ou modifiées par le staff. Les squads fixes et les squads du bot déjà préparées pour la soirée du jour sont conservées. Les opérations et briefings perdent les références aux squads retirées ; les opérations elles-mêmes restent conservées.

Les comptes, profils, inscriptions Discord et discussions sont conservés. Une archive privée des squads retirées et de leurs liens aux opérations est enregistrée dans `discordIntegration.dailyResets[day]`. Elle sert aussi de marqueur durable : la transaction n'est pas rejouée le même jour, même après une réponse perdue ou un redémarrage. Les squads créées après le premier nettoyage sont donc conservées.

La publication attend la confirmation du nettoyage. En cas d'échec, aucune intention d'envoi n'est enregistrée et aucun message n'est posté ; le prochain cycle réessaie. Les protections existantes contre un double envoi Discord restent actives. Un message déjà envoyé ou retrouvé après un envoi incertain ne déclenche jamais de nettoyage rétroactif. Le nettoyage ne peut être demandé que par le bot authentifié sur l'interface locale, entre 10 h et le verrouillage de 20 h 30 pour le jour courant.

Les destinations vocales et visites des squads supprimées sont révoquées et l'état est resynchronisé par le mécanisme existant de l'API.

## Vérification

278 tests automatisés réussis. Les cinq nouveaux contrôles couvrent : suppression de squads temporaires manuelles et peuplées ; conservation exacte d'une squad fixe et de son membre également inscrit en temporaire ; conservation d'une squad du bot du jour ; nettoyage des références d'opération ; archive, reprise et non-répétition après création d'une nouvelle squad ; créneau Paris ; nettoyage avant publication ; échec et reprise ; message déjà envoyé ou retrouvé ; refus d'un jeton utilisateur ordinaire sur l'endpoint réservé au bot.

Traces : `artifacts/daily-cleanup-all-tests.txt`, `artifacts/discord-cleanup-tests.txt`.

Livraison côté API et bot. L'application Windows et le flux d'installation restent en 0.31.0 ; aucun installeur publié n'est remplacé. La note du nettoyage est ajoutée à l'entrée du jour sur le site et GitHub ; les clients déjà installés conservent leurs notes embarquées jusqu'à une prochaine mise à jour cliente.

Le message du 12 décembre ayant déjà été envoyé, la mise en service ne supprime pas les squads en cours. Le premier nettoyage réel accompagnera le prochain nouveau message quotidien. Le déclenchement réel de ce prochain cycle n'est pas encore observé ; le comportement est validé avec une horloge contrôlée.

## Mise en service du 12 décembre 2026

API activée dans `0.31.0-discord-031` et bot dans `0.3.1-20261212`, sans joueur en vocal. Sauvegardes privées : `/var/backups/hexagone/server-discord-031-20261212` et `/var/backups/hexagone/bot-0.3.1-20261212`. Les fichiers des comptes et discussions sont restés identiques pendant le redémarrage : 48 comptes, 7 squads et 0 opération conservés. LiveKit conserve son PID 2053231.

Contrôle après démarrage : bot prêt, même message quotidien, toutes les squads présentes avant le déploiement toujours présentes, aucun nettoyage rétroactif. Le nouvel endpoint répond avec le refus attendu pour une date passée. Cette vérification utilise une sélection de champs côté serveur pour ne pas afficher le contenu des sauvegardes privées.

Notes du site et de GitHub actualisées. Les deux flux signés et téléchargements directs restent ceux de 0.31.0 ; leur signature, empreinte et lien ont été revérifiés. Aucun installeur existant n'a été remplacé.
