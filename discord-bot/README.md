# Bot Discord HEXAGONE

## État

Le bot est actif sur le VPS depuis le 10 décembre 2026. Le tableau de bord 0.6.9 est accessible sur [hexagone.lotus-order.fr/bot/](https://hexagone.lotus-order.fr/bot/), avec les comptes admins HEXAGONE. Les comptes rendus de validation sont conservés dans `docs/VALIDATION-DISCORD-*.md`.

## Utilisation

1. Dans HEXAGONE, ouvrir Réglages → Mon compte → Compte Discord et copier la commande.
2. Dans le message quotidien Discord, cliquer sur **Lier mon compte**, coller le code ou la commande dans le formulaire privé et valider. La commande slash `/hex-lier` reste disponible.
3. Cliquer sur **Participer / Modifier** pour choisir son type et son rôle. Un membre portant le rôle Discord Squad Lead peut ouvrir **Créer / Modifier ma squad**, choisir son poste et saisir les quantités, par exemple `Builders 5` puis `Pilote 3` sur deux lignes. Ces places s'ajoutent à celle du chef ; la limite reste de 16 joueurs avec lui.
4. Consulter **Mon affectation** pour connaître sa squad ou la raison de son attente. Après 20 h 30, les changements de squads se font dans HEXAGONE.

## Planning Tryhard

Le dimanche à 14 h (Paris), le bot mentionne le rôle Tryhard dans le salon de disponibilités et ouvre le planning de la semaine suivante. Un compte Discord lié portant ce rôle peut répondre. Les admins et le commandement HEXAGONE peuvent consulter les résultats.

La configuration privée du bot accepte `planning.roleId`, `planning.channelId`, `planning.origin` et `planning.enabled`. Par défaut, le bot cherche le rôle Tryhard, utilise le salon quotidien et le domaine HTTPS du tableau de bord. Si le bot écoute sur un port autre que 8791, indique-le dans `discord.planningBotPort` côté serveur HEXAGONE. Les deux services utilisent le secret d’intégration existant.

## Règles retenues

- Chaque jour, un message de disponibilités est prévu à 10 h, fuseau `Europe/Paris`.
- Un joueur choisit un type et un rôle. Les quatre types sont INFANTERIE, TANK, FOB et RECON. Les valeurs techniques des rôles restent celles de HEXAGONE, avec leurs libellés actuels dans Discord.
- Un membre ayant le rôle Discord Squad Lead ouvre une squad : nom, type, son poste et les autres postes souhaités. Les postes peuvent être répétés, avec 16 places maximum, chef compris. Il ouvre au plus une squad par soirée.
- Les inscrits restent en attente jusqu’à leur sélection par un Squad Lead. Le chef choisit le joueur et le poste ; aucune affectation automatique avant 20 h 30.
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

À 20 h 30, les inscrits liés à un compte HEXAGONE et encore sans escouade sont regroupés en infanterie. Le staff peut leur nommer un chef. Le bot crée plusieurs squads de renforts si plus de 16 joueurs sont concernés.

À partir de 20 h 30, le service demande à l'API de créer une opération `OP JJ/MM/AAAA 21:00`, programmée à 21 h, heure de Paris. L'API y inscrit les squads préparées par le bot qui sont encore présentes et disponibles. Les squads déjà dans une autre opération sont laissées en place ; aucune opération vide n'est créée. La création est enregistrée pour éviter les doublons après redémarrage et n'est pas rejouée si un admin supprime ensuite l'opération. Le briefing n'est pas ouvert automatiquement.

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

Avant le message de 10 h (heure de Paris), le bot archive et retire les anciennes escouades de la catégorie SQUAD. Les squads déjà préparées pour la soirée du jour dans le panneau du bot restent en place. Le bot archive aussi ses anciennes opérations et retire les escouades supprimées des opérations encore présentes.

La transaction est effectuée une seule fois par jour. Une panne ou un redémarrage ne supprime pas les squads créées après ce nettoyage. Une publication déjà confirmée ou retrouvée ne déclenche aucun nettoyage rétroactif. Si l’API refuse le nettoyage, le bot attend avant d’envoyer le message.

## Arrivée en retard — bot 0.3.2

Le bouton « En retard » ouvre une inscription avec le type de squad, le rôle et la disponibilité à 21 h. L’heure d’arrivée est facultative (Paris). Le marqueur RETARD apparaît dans l’attente, dans le menu des candidats et dans la liste des membres, y compris après affectation. Un retard n’empêche pas un Squad Lead de sélectionner la personne avant le verrouillage habituel de 20 h 30.

« Participer / Modifier » reprend le statut enregistré ; choisir « Présent à 21 h » retire le retard et son heure sans retirer la personne de sa squad. Le champ interne `late` conserve son sens historique (inscription après le verrouillage) ; `delayed` et `arrivalTime` portent l’arrivée après 21 h.

## Tableau de bord web — bot 0.4.0

Disponible sur `/bot/`, avec les comptes **administrateurs HEXAGONE existants**. Le bot lit le fichier de comptes de l’API ; il n’écrit pas de compte et n’utilise pas les sessions de l’application. Cette première version présentait les modules Accueil, Tickets et Vocaux temporaires « À venir ». Ils sont configurables à partir de la version 0.5.0 décrite ci-dessous.

Les pages disponibles montrent les données réelles : état du service, soirée du jour, inscrits, retards, attente et squads. La configuration permet d’activer ou de suspendre la publication quotidienne de 10 h ; elle ne supprime pas le message déjà envoyé. Le journal conserve les connexions et modifications faites depuis ce tableau de bord, jusqu’à 500 événements. Ce n’est pas un journal historique de toutes les actions Discord.

Ajouter à la configuration privée du bot :

```json
"dashboard": {
  "enabled": true,
  "url": "https://hexagone.lotus-order.fr/bot/",
  "accountsDir": "/CHEMIN/PRIVE/DES/COMPTES/HEXAGONE",
  "trustProxy": true
}
```

`accountsDir` est le `dataDir` privé de l’API et doit contenir `hex-accounts.json`. Le service doit pouvoir le lire ; ne pas exposer ce dossier par Nginx. `trustProxy` accepte `X-Real-IP` uniquement depuis un proxy local qui écrase cet en-tête. Le bot reste lié à `127.0.0.1`. Inclure `dashboard/nginx.conf` dans le serveur HTTPS correspondant, puis tester et recharger Nginx. La règle fournit sa propre CSP : la page de téléchargement interdit le JavaScript par défaut.

Sessions web distinctes en mémoire, expiration de 12 h, cookie HttpOnly/Secure/SameSite Strict. Le redémarrage du bot déconnecte seulement le tableau de bord. Un compte supprimé, un mot de passe réinitialisé ou un retrait des droits admin invalide son accès au prochain appel. Les écritures vérifient l’origine, un jeton CSRF et la révision des réglages. Elles passent dans la file du bot et préservent les secrets de la configuration. Les réglages et le journal utilisent des fichiers privés et des remplacements atomiques. Aucun identifiant de session n’est placé dans le stockage du navigateur.

Tests : `node --test tests/dashboard.test.mjs` et `node tests/dashboard-ui.mjs` (Chrome sans fenêtre, comptes et configuration temporaires isolés). Le second vérifie aussi la conservation du focus, des réglages non enregistrés et du défilement lors des actualisations.

## Modules communautaires — bot 0.5.0

Sept pages sont disponibles : Accueil & départs, Rôles automatiques, Vocaux temporaires, Permissions du bot, Tickets, Statistiques et Messages interactifs. Les réglages sont désactivés à l’installation pour préparer la transition depuis DraftBot sans doublon. Enregistrer un brouillon ne publie pas de panneau ; utiliser ensuite « Publier / actualiser ».

Dans Permissions du bot, choisir les rôles Discord autorisés pour chaque groupe de commandes. Les administrateurs Discord conservent leurs accès. `/hex-admin` liste les outils, `/hex-ticket` ouvre une demande, `/hex-vocal` affiche les commandes du vocal personnel, `/hex-message nom` publie un brouillon et `/hex-role` permet la gestion des rôles autorisés. Les commandes de soirée restent disponibles.

Pour l’accueil et les rôles d’arrivée, activer **Server Members Intent** dans le portail développeur Discord → application HEXAGONE → Bot. Pour sauvegarder les conversations des tickets, activer aussi **Message Content Intent**. Le bouton « Recharger les accès » du tableau de bord reconnecte le Gateway après modification. Les permissions Gérer les rôles, Gérer les salons, Déplacer les membres et Gérer les fils sont contrôlées selon les fonctions utilisées ; la position du rôle du bot reste déterminante. Il n’est pas nécessaire de lui accorder Administrateur.

Le stockage privé `discord-modules.json` conserve les réglages, les attributions suivies et les références aux salons/messages créés. Les archives de tickets sont dans `ticket-transcripts/`, téléchargeables uniquement par les admins HEXAGONE dans la page Tickets. Elles gardent les messages et liens de pièces jointes, pas une copie permanente des pièces jointes.

Les détails, limites et validations sont dans [VALIDATION-DISCORD-0.5.0](../docs/VALIDATION-DISCORD-0.5.0.md). Tests : `node --test tests/community*.test.mjs` et `node tests/community-ui.mjs`. Ces essais sont isolés et n’envoient aucun message sur le serveur de la team.

Le runtime des modules nécessite Node 22 ou plus récent et ses dépendances dédiées : `npm ci --prefix discord-bot --omit=dev --ignore-scripts`. Le manifeste du bot est indépendant du paquet Windows ; il verrouille `ws` en 8.23.2. Ne pas supposer que le dossier de dépendances d’une ancienne version REST du bot contient le client Gateway.

## Édition et gestion web — bot 0.6.0

Les modules désactivés sont repliés. La page ESCOUADES gère directement les squads de l’application : création, postes, affectations, glisser-déposer, chef, adjoints et opération. Elle exige l’API contenant la route locale privée `admin-squads` ; un ancien serveur ne suffit pas. Les changements manuels sont protégés du planificateur.

Les aperçus d’accueil sont cliquables et les images peuvent être importées sur le VPS, également pour les messages interactifs. Les rôles et emojis sont repris du serveur Discord. Les fichiers sont dans `dashboard-images/`, privés sur disque et servis uniquement par leurs URLs exactes aléatoires. Limites : 5 Mo par image, 256 Mo de stockage total, PNG/JPEG/GIF/WebP.

Les générateurs vocaux disposent des options avancées et du panneau de quatorze commandes, avec mention du créateur, listes d’accès, purge, restrictions média et sauvegarde. La page Tickets permet de consulter les anciens tickets, leurs logs et les conversations sauvegardées, même quand les nouveaux tickets sont désactivés. Voir [VALIDATION-DISCORD-0.6.0](../docs/VALIDATION-DISCORD-0.6.0.md) pour les limites et vérifications. Essai complet : `node tests/dashboard-editor-ui.mjs`.

## Connexion mémorisée — bot 0.6.1

Cocher « Rester connecté pendant 30 jours » sur la page de connexion pour conserver la session après fermeture du navigateur ou redémarrage du bot. Les sessions mémorisées sont dans le fichier privé `dashboard-sessions.json`, avec des jetons hachés. La déconnexion, l’expiration, un retrait des droits admin constaté ou une réinitialisation du mot de passe invalident l’accès. Sans la case, la connexion reste limitée à la session du navigateur et à 12 heures côté serveur. Les sessions de l’app Windows ne sont pas modifiées.

## Plusieurs adjoints — bot 0.6.3

Dans ESCOUADES, coche les membres souhaités sous « Adjoints ». Décocher un joueur retire uniquement son rôle. Les chefs et les admins peuvent aussi les nommer dans l’app, via Mon escouade → Gérer → Nommer adjoint. Voir [la validation 0.32](../docs/VALIDATION-0.32.0.md).

## Messages et vocaux temporaires — bot 0.6.4

- Les aperçus affichent le Markdown, les emojis, les liens de salons et les images. Les messages enregistrés restent à droite de l’éditeur.
- Un bouton peut attribuer plusieurs rôles. Clique à nouveau une fois tous les rôles obtenus pour les retirer ensemble.
- Le panneau d’un vocal est renvoyé en cas d’échec et le salon se ferme quelques secondes après le dernier départ.

## Sélecteur d’emojis — bot 0.6.5

Les champs de message et les boutons proposent les emojis Unicode et ceux du serveur, avec recherche et catégories. Les données proviennent de Unicode Emoji 17.0 et de CLDR 48 en français. Voir [la licence des données](dashboard/UNICODE-LICENSE.txt).

## Panneau de tickets — bot 0.6.6

Dans Tickets → Panneau d’ouverture, active « Afficher dans un embed » pour ajouter un titre, une couleur et une image. Enregistre puis clique sur « Publier / actualiser le panneau » pour mettre à jour le message Discord existant.

## Groupes de boutons — bot 0.6.7

Dans Messages interactifs, chaque groupe correspond à une rangée Discord. Ajoute jusqu’à cinq boutons par groupe. Les flèches changent l’ordre et la fenêtre « Modifier » permet de déplacer un bouton vers un autre groupe. Les messages existants gardent leur disposition jusqu’à leur actualisation.

## Navigation, tickets et escouades — bot 0.6.8

- Le menu est organisé par catégories. « Logs des tickets » ouvre directement l’historique.
- La page Escouades affiche une composition à la fois et place les escouades Discord en tête. Recherche un inscrit pour l’affecter ou glisse un joueur vers un poste ou une escouade.
- Une temporaire peut être créée avec plusieurs rôles et un nombre de places par rôle.

## Recrutement d’une squad retouchée — bot 0.6.9

Avant 20 h 30, le chef actuel d’une squad du soir peut y affecter des joueurs depuis Discord même si sa composition a été modifiée dans HEXAGONE. Les places et les affectations sont vérifiées dans l’app.
