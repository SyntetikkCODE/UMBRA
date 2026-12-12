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
