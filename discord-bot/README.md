# Bot Discord HEXAGONE — préparation

## État

Cette première base est testable localement. Elle ne contient pas encore le service connecté à Discord ni l'endpoint de synchronisation dans l'API HEXAGONE. Aucun message Discord n'est envoyé, aucune donnée de production n'est modifiée et aucun compte fictif n'est créé dans l'app. Le client et l'API publiés restent en 0.26.0.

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
- `signatures.mjs` : vérification Ed25519 des interactions Discord ; le service HTTP devra aussi dédupliquer leurs identifiants.
- `hexagone-batch.mjs` : préparation des squads temporaires au format HEXAGONE, sans écriture.

Depuis la racine du dépôt :

```powershell
node --test tests/discord-roster.test.mjs
node discord-bot/demo.mjs
```

## Branchements restant à réaliser

1. Créer l'application Discord HEXAGONE dans le compte du propriétaire, puis configurer son serveur, le salon quotidien et le rôle Squad Lead par leurs identifiants.
2. Mettre en place une liaison vérifiée entre chaque compte Discord et son compte HEXAGONE. Ne pas rapprocher automatiquement les pseudos et ne pas demander les mots de passe HEXAGONE dans Discord.
3. Relier les interactions aux modules et revérifier les droits des chefs. Les permissions proviennent exclusivement d'interactions Discord authentifiées et d'une lecture fiable des rôles, jamais d'un champ choisi par l'utilisateur.
4. Ajouter un endpoint HEXAGONE limité aux squads appartenant au bot. Il devra revérifier 20 h 30 dans la transaction d'écriture, préserver les modifications manuelles et réutiliser les identifiants de squads/postes existants.
5. Traiter explicitement la reprise du lendemain et les anciennes temporaires du bot, notamment si un vocal est encore utilisé ou si le staff a repris une squad. Ne pas effacer arbitrairement les squads existantes.
6. Installer un service distinct sur le VPS OVH, avec configuration privée et redémarrage automatique ; tester dans un salon Discord dédié avant le message quotidien réel.

Le token du bot et les secrets d'intégration doivent rester dans une configuration privée hors du dépôt. Ne pas les envoyer dans le chat. Le bot n'a pas besoin de la permission Administrateur ni d'un accès au contenu de toutes les discussions pour les fonctionnalités prévues.

Références : [composants Discord](https://docs.discord.com/developers/components/reference), [interactions et signatures](https://docs.discord.com/developers/interactions/receiving-and-responding).
