# HEXAGONE 0.23.0 — Wardogs Companion

Téléchargement officiel : https://hexagone.lotus-order.fr/

- Liste des vocaux : clique sur ta squad pour te connecter directement. Les admins peuvent visiter toutes les squads ; l’accueil est ouvert à toute l’équipe. Sans accès à une squad, le clic ouvre sa fiche.
- Réglages → Voix & vidéo : diagnostic en direct, périphériques, tests micro et caméra.
- Overlay vocal → Déplacer librement : glisser le salon et ses joueurs, puis Valider. Annuler garde la position précédente ; les quatre coins restent disponibles.
- Le bouton Membres en haut à droite ouvre la présence par grade. La gestion des permissions et des mots de passe se trouve dans Réglages → Membres, pour les admins.
- Panneau vocal en bas à gauche : micro, son, caméra et partage. Le guide et les réglages sont près du profil ; la déconnexion du compte est dans Réglages → Mon compte. Les salons textuels peuvent être repliés.
- À la connexion, les patchs manqués apparaissent dans une fenêtre centrale. Sans nouveauté, elle reste masquée. Au premier passage depuis l’ajout du suivi, seul le patch actuel est présenté.
- Une présentation de l’overlay vocal apparaît une fois par compte sur ce PC. Son bouton ouvre directement Réglages → Voix & vidéo → Overlay vocal ; l’activation reste facultative.
- Le sélecteur de partage sépare Applications et Écran entier. Applications s’ouvre par défaut ; choisis explicitement une source avant de partager. Le son de Windows est optionnel. Les médias restent dans le vocal actuel et s’arrêtent à sa sortie ou lors d’un déplacement.
- Clique sur En direct ou sur l’icône caméra près du pseudo pour regarder le flux. Chaque membre du vocal peut partager ; les autres flux ne sont pas chargés automatiquement.
- Escouades → Modèles : enregistrer une composition sans joueurs et la réutiliser. Les modèles restent sur ce PC, par compte et serveur.
- Radio : régler les touches de communication, ou ajouter une liaison personnelle et choisir ses escouades. Les touches restent enregistrées même si une squad est supprimée.
- Réglages → Raccourcis d’actions : ajouter une action, appuyer sur une touche clavier, souris ou manette, puis Entrée. Les touches doivent être différentes ; les raccourcis sont actifs pendant la connexion au vocal.

Les comptes et messages partagés restent sur le serveur choisi. Aucun compte de démonstration n’est ajouté. Aucun enregistrement audio/vidéo n’est effectué par l’application.

La candidature SignPath Foundation a été refusée faute de visibilité publique suffisante. Cette version ne revendique aucune signature Authenticode SignPath. Le canal de mises à jour conserve sa signature Ed25519 existante.

Notices tierces et sources LGPL : LICENCES. Politique de confidentialité dans les sources publiques du projet.

- Lecteur vidéo : icônes Plein écran et Lecteur réduit flottant. En plein écran, les commandes micro, casque, caméra, partage et départ du vocal restent accessibles ; Échap quitte le plein écran.
- Le partage cible désormais 720p à 30 images/s, avec priorité à la fluidité lorsque le débit est limité. La cadence effective dépend du PC, de la source partagée et du réseau.

- Son du partage : curseur indépendant de 0 à 200 % et sourdine sous la vidéo. Un clic droit (ou le bouton Options) ouvre le menu du stream : arrêter de regarder, lecteur réduit, atténuation pendant les conversations et force réglable. Les réglages sont personnels et mémorisés par joueur, compte et serveur. Un stream doit transmettre du son pour permettre son réglage ; ton propre partage ne te revient pas en écho.

- Réglages → Notes de mise à jour : toutes les versions depuis les premiers prototypes, consultables sans connexion Internet. Clique sur une version pour déplier ses nouveautés et corrections. Historique également sur https://hexagone.lotus-order.fr/patchnotes/ et dans CHANGELOG.md sur GitHub.

- Mon escouade → Prendre ce poste : change de place libre sans quitter la squad, même pour le chef ou l’adjoint. Ton ancien poste est libéré.
- Infanterie devient Entry Frag, Sniper devient Recon et l’ancien Recon devient Breacher. Les anciens profils et modèles suivent le bon rôle ; les responsabilités ne changent pas.
- Avant de partager, choisis 480p, 720p, 1080p ou Source. La définition est un maximum qui conserve les proportions ; Source ne limite pas les dimensions. Cible : 30 FPS selon le PC et le réseau. Le choix est repris au partage suivant.
- Le son du partage est capturé sans traitement micro et encodé en stéréo à 128 kbit/s. Son volume et l’atténuation restent personnels dans le lecteur ; une atténuation active peut faire baisser le niveau pendant les conversations.

- Un son signale qu’un autre joueur de ton salon démarre un partage, même si tu ne regardes pas son écran. Il respecte Réglages → Voix & vidéo → Sons de notification, le volume, la sortie et le casque coupé. Rejoindre un salon où un partage existe déjà ne rejoue pas cette alerte.
- Admin : glisse le nom d’un joueur connecté sous son vocal vers un autre vocal dans la colonne de gauche. L’accueil est aussi une destination. Si la squad cible est en briefing, le joueur rejoint son briefing. Son escouade et son poste restent inchangés ; cliquer sur son propre vocal le ramène normalement dans sa squad.
- Textuel : un point blanc indique des messages non lus ordinaires, sans son. Un compteur jaune indique tes mentions ou @everyone ; seul un destinataire reçoit le ping sonore, selon ses réglages. Ouvrir le salon efface son indicateur.

- Raccourcis ² : la touche française est reconnue par Windows pour parler ou lancer une action personnalisée, même si HEXAGONE est en arrière-plan. Les raccourcis déjà enregistrés avec le libellé ² sont repris automatiquement ; une touche en conflit doit être libérée avant de réaffecter le même raccourci.

- Partage d’une application : coche « Partager le son de l’application » pour transmettre uniquement ce programme. Plusieurs fenêtres du même programme peuvent partager leur son. Cette fonction nécessite une version compatible de Windows (Windows 11) ; sinon le partage reste possible sans son.
- Écran entier : la case « Partager tous les sons du PC » transmet l’audio global. Changer d’onglet remet cette case à zéro pour confirmer explicitement le nouveau choix.
- Le diffuseur entend maintenant une confirmation quand son partage est lancé avec succès. Ce son respecte le volume des notifications, la sortie choisie et le casque coupé.

- Déplacement vocal : ajouter un joueur ne déconnecte plus les personnes du salon de destination. Si une liaison vocale est coupée de façon inattendue, l’app tente de la rétablir automatiquement. Au retrait d’un invité, une brève resynchronisation reste possible pour révoquer son ancien accès privé, sans reconnexion manuelle.

- Répartition dans le casque : Réglages → Voix & vidéo → Transmission & écoute. Choisis les deux oreilles, la gauche ou la droite pour chaque réseau ; le réglage est local et ne change pas le son stéréo des partages.
- Opération est accessible aux joueurs des escouades inscrites à la même opération (F10 par défaut). Les leaders conservent leur réseau réservé.
- Barre des tâches Windows : pastille blanche pour les messages non lus, rouge pour les mentions personnelles et @everyone. Lire le salon concerné retire ses notifications ; les autres restent signalées.

Overlay vocal : Réglages → Voix & vidéo → Overlay vocal. Activer, choisir le coin et l’écran, puis utiliser l’aperçu. L’overlay reste visible quand l’app est réduite et laisse les clics au jeu. Utiliser le plein écran fenêtré ; le plein écran exclusif n’est pas pris en charge. Volume de sortie : jusqu’à 300 % dans Voix & vidéo.

Préparation des escouades : les admins peuvent décocher « Rejoindre cette escouade » à la création. Une escouade vide reste disponible, avec un chef attribué au premier joueur qui la rejoint. Clic droit sur un vocal pour ouvrir ou modifier son escouade. Ordre personnel des vocaux par glisser-déposer ; déplacement des cartes dans une opération réservé aux admins. Déconnexion du compte : Réglages → Mon compte.
