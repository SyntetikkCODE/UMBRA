# Tableau de bord 0.6.0 — 15 décembre 2026

## Interface et médias

Les modules désactivés montrent leur titre et leur interrupteur. Leurs champs sont rendus à l’activation ; une désactivation non enregistrée garde un bouton Enregistrer. Les générateurs et leur panneau suivent aussi cette règle. Les archives de tickets sont consultables même si la création de nouveaux tickets est désactivée. Les brouillons et le défilement restent conservés pendant les actualisations.

Les pages utilisent la largeur disponible, avec des grilles adaptées au grand écran et au mobile. Les aperçus d’accueil sont affichés à droite ; cliquer sur le titre, le texte ou la couleur sélectionne le champ correspondant. Cliquer sur l’image ouvre le choix de fichier. Les messages interactifs peuvent également importer leurs images et choisir un emoji du serveur. Les sélecteurs de rôles reprennent les rôles Discord et leurs noms, avec recherche.

Les images PNG, JPEG, GIF et WebP sont hébergées par le bot sur le VPS. Limite de 5 Mo par image et quota total de 256 Mo, contrôle du format par signature, refus des contenus SVG/HTML/vidéo, contrôle de taille des grands PNG. L’import exige une session admin, une origine valide et un jeton CSRF. Les noms publics sont aléatoires ; aucune liste ni chemin disque n’est exposé. Les fichiers restent dans un dossier privé ; seules leurs URLs exactes sont publiques pour permettre les aperçus et la récupération par Discord. Leur suppression n’est pas automatisée afin de ne pas casser les images déjà publiées. Pas de téléchargement serveur d’une URL fournie par l’utilisateur.

## Gestion des escouades

La page s’appelle **ESCOUADES** et utilise les comptes et squads réels de l’application. Création fixe/temporaire sans inscription automatique de l’admin, édition du nom/type, suppression confirmée, ajout/retrait de places, choix des rôles, affectation par liste ou glisser-déposer, retrait d’un joueur, chef, adjoint et association à une opération existante.

Le déplacement est atomique : une place occupée est refusée et la révision est vérifiée dans la file des comptes avant écriture. Un déplacement entre deux types de squad conserve l’inscription dans l’autre formation. Un simple changement de poste dans la même squad conserve le chef et l’adjoint. Le départ d’un chef transfère la responsabilité à l’adjoint ou à un membre restant, comme pour la suppression d’un membre dans l’application. Les squads fixes occupées ne restent pas sans chef. Les changements manuels sont protégés du planificateur du bot ; les nouvelles temporaires créées ici sont visibles dans son panneau du jour.

L’API utilise une route d’intégration locale authentifiée par le secret du bot et vérifie aussi le compte admin HEXAGONE. Les requêtes transmises par un proxy sont refusées. Aucune connexion d’application n’est créée ni remplacée. Seuls les comptes, squads et opérations nécessaires sont renvoyés ; aucun mot de passe, profil image complet ou secret. Après écriture, les abonnés de l’app sont notifiés et les accès vocaux sont réconciliés. Le tableau se rafraîchit périodiquement, sans interrompre une sélection en cours.

## Vocaux temporaires

Chaque générateur configure la source des permissions (catégorie ou générateur), le nom, les places, l’extension vers une nouvelle catégorie quand la limite de 50 salons est atteinte, les permissions du créateur, les rôles d’accès, de modération et de protection, les rôles admis ou exclus des commandes, les boutons affichés et les réglages sauvegardables. Les catégories supplémentaires créées sont suivies ; elles ne sont pas supprimées automatiquement.

Le panneau du chat vocal mentionne uniquement son créateur lors de sa création. Il affiche les listes et jusqu’à quatorze commandes : Ouvert, Fermé, Privé, Liste blanche, Liste noire, Purge, Micro, Vidéo, Soundboards, Statut, Transférer, Réglages, Sauvegarder et Réclamer. Les boutons sont groupés par cinq au plus, dans la limite Discord de cinq lignes. Les modals utilisent les sélecteurs Discord de membres/rôles pour les listes et le transfert.

Les permissions de catégorie sont conservées et les restrictions explicites sont appliquées aux overwrites. La liste blanche garde les permissions sélectionnées ; les rôles modérateurs/protégés restent préservés. La purge déconnecte les membres ordinaires du salon, en conservant le propriétaire, le bot, le staff, les rôles protégés et les membres de la liste blanche. Le propriétaire ou un rôle autorisé doit effectuer les modifications ; la reprise exige sa présence et l’absence du propriétaire précédent. La sauvegarde conserve le nom, les places, la confidentialité, les restrictions média et les listes pour les prochaines créations de ce propriétaire dans ce générateur.

Les anciens générateurs sont lus avec des valeurs par défaut pour les nouvelles options. Les salons existants gardent leurs références et leur propriétaire. La suppression des salons vides et les reprises après création incertaine restent actives. Les fonctionnalités dépendant des intents Discord restent soumises aux accès du portail développeur ; leur état n’a pas été modifié automatiquement.

## Tickets et logs

L’historique propose une recherche par numéro, membre ou motif et un filtre par état, indépendamment de l’activation du module. Le détail montre les événements d’ouverture/fermeture, leur auteur, les motifs et la conversation sauvegardée, avec export JSON. Les anciens tickets HEXAGONE sont repris à partir de leurs informations existantes ; aucune archive DraftBot n’est inventée ni importée.

Les archives restent privées et nécessitent une session admin. Le texte est échappé dans le lecteur ; seules des pièces jointes HTTPS sont proposées en lien. L’absence de sauvegarde est indiquée. Message Content Intent reste nécessaire pour produire de nouvelles sauvegardes ; un ticket supprimé sans sauvegarde n’a pas de conversation récupérable.

## Vérification

**303 tests automatisés réussis**, puis 24 contrôles ciblés après les derniers ajustements d’intégration. Les nouveaux tests couvrent les images publiques opaques et leur import protégé, le rejet des contenus exécutables, la gestion atomique des squads, les conflits de révision, le maintien des appartenances fixe/temporaire, les permissions de la route locale et le panneau vocal avec mention, listes, modes et sauvegarde.

Trois parcours Chrome sans fenêtre valident la connexion, les sections repliées, le clic sur l’aperçu, un véritable import local avec affichage de l’image, la sélection d’emoji, la création d’une squad et l’affectation/glisser-déposer avec des comptes isolés, les quatorze options vocales, le détail d’un ticket archivé, les formulaires stables et les mises en page large/mobile. Captures dans `artifacts/dashboard-060/`. Traces : `artifacts/{all-tests-060,focused-060,final-tests-060,editor-ui-060,ui-060,dashboard-ui-060}.txt`.

Les interactions Discord et les médias de tests sont isolés : aucun message ni compte de test n’a été créé en production. Les cas avancés du panneau ont été vérifiés avec une API Discord simulée ; leur utilisation par de vrais joueurs reste à vérifier après configuration des générateurs.

## Livraison

API activée dans `/opt/umbra/releases/0.31.0-dashboard-060`, bot dans `/opt/hexagone-discord/releases/0.6.0-20261215`. Sauvegarde privée préalable : `/var/backups/hexagone/dashboard-0.6.0-20261215`. Aucun participant LiveKit n’était connecté avant le redémarrage de l’API ; LiveKit lui-même conserve le PID 2053231. Le Gateway Discord est connecté.

Contrôle de reprise : **49 comptes, 6 squads, 1 opération**, tous les mots de passe et affectations conservés, inscriptions et identifiants des messages quotidiens inchangés. La nouvelle route de squads a été lue avec le secret local et un compte admin réel, sans utiliser son mot de passe ni émettre de session d’application. Le client Windows reste en 0.31.0 ; aucun installeur existant n’est remplacé.

Références : [composants et modals Discord](https://github.com/discord/discord-api-docs/blob/main/developers/components/reference.mdx), [statut et limites des salons](https://github.com/discord/discord-api-docs/blob/main/developers/resources/channel.mdx), [permissions vocales](https://github.com/discord/discord-api-docs/blob/main/developers/topics/permissions.mdx).
