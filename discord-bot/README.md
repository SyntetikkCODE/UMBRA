# Bot Discord HEXAGONE

## État

Le bot est actif sur le VPS depuis le 10 décembre 2026. Le client et l'API 0.27.0 sont publiés. Le salon et le rôle Squad Lead sont configurés ; le message quotidien et les interactions signées sont opérationnels. Les premiers comptes liés et inscriptions ont été observés. La répartition complète d'une soirée et le prochain passage à 20 h 30 restent à valider avec les joueurs.

## Utilisation

1. Dans HEXAGONE, ouvrir Réglages → Mon compte → Compte Discord et copier la commande.
2. Dans le message quotidien Discord, cliquer sur **Lier mon compte**, coller le code ou la commande dans le formulaire privé et valider. La commande slash `/hex-lier` reste disponible.
3. Cliquer sur **Participer / Modifier** pour choisir son type et son rôle. Un membre portant le rôle Discord Squad Lead peut ouvrir **Créer / Modifier ma squad**, choisir son poste et saisir les quantités, par exemple `Builders 5` puis `Pilote 3` sur deux lignes. Ces places s'ajoutent à celle du chef ; la limite reste de 16 joueurs avec lui.
4. Consulter **Mon affectation** pour connaître sa squad ou la raison de son attente. Après 20 h 30, les changements de squads se font dans HEXAGONE.

## Règles retenues

- Chaque jour, un message de disponibilités est prévu à 10 h, fuseau `Europe/Paris`.
- Un joueur choisit un type et un rôle. Les quatre types sont INFANTERIE, TANK, FOB et RECON. Les valeurs techniques des rôles restent celles de HEXAGONE, avec leurs libellés actuels dans Discord.
- Un membre ayant le rôle Discord Squad Lead ouvre une squad : nom, type, son poste et les autres postes souhaités. Les postes peuvent être répétés, avec 16 places maximum, chef compris. Il ouvre au plus une squad par soirée.
- Une inscription antérieure à la création des squads reste en attente, puis reçoit un poste compatible dès qu'une squad l'offre.
- Le bot choisit la squad, mais ne change ni le type ni le rôle demandés par le joueur. Les places compatibles existantes sont conservées ; les nouvelles inscriptions vont vers les squads compatibles les moins remplies.
- Les squads sont ouvertes par leurs chefs. Le bot n'invente pas automatiquement une seconde squad d'infanterie au seuil de 8 joueurs dans ce fonctionnement révisé.
- Les squads préparées sont temporaires. Les fixes sont conservées. Un joueur déjà dans une temporaire gérée manuellement reste en attente au lieu d'être retiré de sa squad par le bot.
- À 20 h 30 exactement, le plan est figé sur le dernier état confirmé par HEXAGONE. Les présences et retraits tardifs peuvent être enregistrés dans Discord, sans modifier ce plan dans l'app. Le staff peut figer plus tôt.
- Une perte de connexion ou un redémarrage ne doit pas créer un deuxième message quotidien : l'intention d'envoi est enregistrée avant la requête ; un résultat incertain doit être retrouvé ou vérifié avant tout nouvel envoi.

Le rôle Discord Squad Lead fait autorité pour ouvrir une squad. Le grade permanent affiché dans HEXAGONE ne reçoit pas de nouveaux droits par cette préparation.

## Modules et essais

- `schedule.mjs` : horaires Paris, changements heure d'été/hiver et fenêtre de synchronisation.
- `roster.mjs` : inscriptions, templates de squads, affectation, liste d'attente et verrouillage.
- `store.mjs` : persistance atomique, modifications sérialisées, conservation d'un fichier illisible.
- `daily.mjs` : intention de publication persistante et reprise des envois incertains.
- `messages.mjs` : données des messages, formulaire type/rôle et éditeur de composition avec ajouts de postes répétés.
- `signatures.mjs`, `http.mjs` : interactions signées, limite de taille, réponse immédiate avant les tâches lentes.
- `controller.mjs` : commandes, formulaires, déduplication et vérification des rôles des chefs.
- `publisher.mjs`, `clients.mjs` : appels Discord et API privée HEXAGONE, reprise des publications incertaines.
- `server/discord-integration.mjs` : codes de liaison à usage unique et écritures limitées aux temporaires du bot.
- `run.mjs`, `process-lock.mjs` : démarrage, configuration privée et verrou empêchant deux instances concurrentes.

Depuis la racine du dépôt :

```powershell
node --test tests/discord-roster.test.mjs
node --test tests/discord-integration.test.mjs
node tests/discord-link-ui.mjs
node discord-bot/demo.mjs
```

La composition existante est reprise dans le formulaire lors d'une modification. Les formulaires sont privés ; les ouvrir ne crée aucune inscription ou squad. La liste accepte les noms affichés des rôles : « Recon » désigne le rôle actuel Recon, « Breacher » le rôle actuel Breacher.

Le message quotidien contient toutes les squads confirmées dans HEXAGONE, chacune avec sa liste verticale de joueurs, son chef et les émojis des rôles. Les anciennes cartes séparées sont archivées dans la sauvegarde privée puis retirées seulement après confirmation de la mise à jour du panneau. En cas de dépassement des limites Discord, des boutons permettent de changer de page dans le même message.

Le nouveau message quotidien mentionne `@everyone`. Les modifications, changements de page et reprises après redémarrage restent silencieux. Le guide de liaison de compte apparaît uniquement dans son formulaire. Les émojis appartiennent à l'application Discord et reprennent les icônes de `assets/role-icons.mjs` ; leurs PNG sont conservés dans `discord-bot/assets/roles/`.

Les inscrits sans affectation confirmée apparaissent en tête du panneau avec leur rôle et leur type. Ils restent en attente tant qu’un Squad Lead ne les sélectionne pas. Le bouton « Gérer mes joueurs » permet de choisir un poste et un joueur, ou de retirer un membre ; les candidats sont triés par nom et paginés par 25. Les préférences sont affichées, mais le chef choisit le poste.

Le panneau reflète la composition réelle dans HEXAGONE, y compris les ajouts manuels à une squad préparée par le bot. La protection des modifications du staff empêche leur écrasement automatique ; elle ne masque pas les joueurs déjà placés. Un poste manquant est indiqué dans l'attente, avec son rôle précis : le type de squad seul ne suffit pas à affecter un inscrit à un autre rôle.

À 20 h 30, les inscrits encore sans squad temporaire sont regroupés en infanterie, sans chef. Le staff pourra nommer un chef dans HEXAGONE. Les comptes non liés restent en attente ; les joueurs déjà affectés ne sont pas déplacés. La limite de 16 joueurs impose plusieurs squads de renforts si nécessaire.

À partir de 20 h 30, le service demande à l'API de créer une opération `OP JJ/MM/AAAA 21:00`, programmée à 21 h, heure de Paris. L'API y inscrit les squads temporaires préparées par le bot qui sont encore présentes et disponibles. Les squads déjà dans une autre opération sont laissées en place ; aucune opération vide n'est créée. La création est enregistrée pour éviter les doublons après redémarrage et n'est pas rejouée si un admin supprime ensuite l'opération. Le briefing n'est pas ouvert automatiquement.

## Configuration et activation

Le service attend `HEX_DISCORD_CONFIG`, chemin absolu vers un JSON privé contenant :

```json
{
  "applicationId": "IDENTIFIANT_APPLICATION",
  "publicKey": "CLE_PUBLIQUE_DISCORD",
  "botTokenFile": "/etc/hexagone-discord/bot-token",
  "guildId": "IDENTIFIANT_SERVEUR",
  "channelId": "IDENTIFIANT_SALON",
  "squadLeadRoleId": "IDENTIFIANT_ROLE",
  "staffRoleIds": [],
  "enabled": false,
  "dailyEnabled": false,
  "bind": "127.0.0.1",
  "port": 8791,
  "hexagoneUrl": "http://127.0.0.1:8787",
  "integrationSecret": "SECRET_ALEATOIRE_32_OCTETS_HEXADECIMAL",
  "dataDir": "/var/lib/hexagone-discord"
}
```

1. Inviter l'application sur le serveur avec les scopes `bot applications.commands` et les permissions Voir les salons, Envoyer des messages, Intégrer des liens et Voir les anciens messages (entier `84992`). Aucun intent privilégié n'est requis.
2. Créer le token depuis le portail Discord et le placer dans le fichier privé indiqué, sans l'ajouter au dépôt ou au chat. Vérifier les identifiants du salon et du rôle.
3. Configurer l'URL d'interaction HTTPS avec un proxy vers `127.0.0.1:8791/interactions`. Le mode préparation accepte les PING signés sans publier de message.
4. Déployer l'API HEXAGONE contenant l'intégration et ajouter `discord.secret` à sa configuration privée, identique à `integrationSecret`. Les routes du bot refusent les appels transmis par le proxy public, même avec le secret.
5. Publier le client contenant Réglages → Mon compte → Compte Discord. Chaque joueur y récupère une commande `/hex-lier CODE`, valable dix minutes. Aucun rapprochement de pseudos ni mot de passe transmis à Discord.
6. Passer `enabled` à `true` et démarrer une seule instance. Le service vérifie l'identité du bot, le salon, le rôle et la connexion à HEXAGONE avant d'enregistrer les commandes.
7. Tester dans un salon dédié avant de passer `dailyEnabled` à `true` pour le salon quotidien. À la reprise, un message manqué peut être publié entre 10 h et 20 h 30 ; un envoi incertain reste en attente de vérification, sans doublon automatique.

Les squads reprises manuellement sont protégées. Les anciennes temporaires du bot ne sont supprimées que si elles n'ont pas changé et que leur vocal est vide. En cas d'indisponibilité du serveur vocal, les écritures sont suspendues. Les affectations confirmées sont figées à 20 h 30, y compris si une requête attend dans la file d'écriture.

Le token du bot et les secrets d'intégration doivent rester dans une configuration privée hors du dépôt. Ne pas les envoyer dans le chat. Le bot n'a pas besoin de la permission Administrateur ni d'un accès au contenu de toutes les discussions pour les fonctionnalités prévues.

Références : [composants Discord](https://docs.discord.com/developers/components/reference), [interactions et signatures](https://docs.discord.com/developers/interactions/receiving-and-responding).

## Nettoyage quotidien — bot 0.3.1

Juste avant le nouveau message de 10 h (Paris), le bot demande une remise à zéro des anciennes squads temporaires, y compris celles créées ou modifiées dans l’app. Les squads fixes et les squads du bot déjà préparées pour la soirée du jour restent en place. Les opérations perdent les références aux squads supprimées. Les comptes, profils, liaisons Discord et messages sont conservés. Une archive privée des squads retirées est gardée côté serveur.

La transaction est effectuée une seule fois par jour. Une panne ou un redémarrage ne supprime pas les squads créées après ce nettoyage. Une publication déjà confirmée ou retrouvée ne déclenche aucun nettoyage rétroactif. Si l’API refuse le nettoyage, le bot attend avant d’envoyer le message.

## Arrivée en retard — bot 0.3.2

Le bouton « En retard » ouvre une inscription avec le type de squad, le rôle et la disponibilité à 21 h. L’heure d’arrivée est facultative (Paris). Le marqueur RETARD apparaît dans l’attente, dans le menu des candidats et dans la liste des membres, y compris après affectation. Un retard n’empêche pas un Squad Lead de sélectionner la personne avant le verrouillage habituel de 20 h 30.

« Participer / Modifier » reprend le statut enregistré ; choisir « Présent à 21 h » retire le retard et son heure sans retirer la personne de sa squad. Le champ interne `late` conserve son sens historique (inscription après le verrouillage) ; `delayed` et `arrivalTime` portent l’arrivée après 21 h.
