// Shared, player-facing history for the app, website and GitHub changelog.
// Early prototypes are grouped because their individual release logs were not retained.
export const HISTORY_NOTE="Historique reconstitué d’après les versions conservées. Les prototypes 0.1 à 0.3.1 sont regroupés ; chaque note décrit la version à sa sortie.";
export const RELEASE_NOTES=[
{
  "version": "1.1.0",
  "title": "Team Linked",
  "date": "2026-12-29",
  "changes": [
    "Deux squads d’une même opération peuvent partager leur vocal et se séparer à tout moment.",
    "L’app retrouve sa taille et son écran au lancement.",
    "Les mises à jour Windows conservent les raccourcis épinglés."
  ]
},
{
  "version": "1.0.1",
  "title": "Correctif de démarrage Windows",
  "date": "2026-12-28",
  "changes": [
    "HEXAGONE démarre même si la récupération des anciens réglages échoue."
  ]
},
{
  "version": "1.0.0",
  "title": "HEXAGONE 1.0",
  "date": "2026-12-28",
  "changes": [
    "Toutes les escouades sont regroupées dans SQUAD. Les admins déplacent un joueur en le glissant sur une autre squad.",
    "Indique tes disponibilités Tryhard à partir de 21 h dans Planning. Le bot envoie le lien le dimanche à 14 h.",
    "Les opérations se replient, les squads se trouvent par leur nom et les invités apparaissent dans le vocal où ils sont connectés.",
    "Le panneau vocal prend moins de place et permet de retrouver son salon en un clic.",
    "La radio indique quand une liaison est prête. Les réglages et la liste des membres ont une recherche.",
    "Le chat garde ta position et tes brouillons. Un bouton te ramène aux derniers messages.",
    "Sur Discord, les chefs peuvent créer une squad Hélico. Si le propriétaire quitte un vocal temporaire occupé, un autre joueur prend le relais."
  ]
},
{
  "version": "0.32.3",
  "title": "Nettoyage des opérations",
  "date": "2026-12-21",
  "changes": [
    "À 10 h, le bot supprime aussi l’opération qu’il a créée la veille."
  ]
},
{
  "version": "0.32.2",
  "title": "Vocal et briefings",
  "date": "2026-12-20",
  "changes": [
    "Les déplacements vers le briefing et le retour en escouade se font plus rapidement.",
    "Les arrivées et les départs en vocal chargent moins la connexion."
  ]
},
{
  "version": "0.32.0",
  "title": "Plusieurs adjoints",
  "date": "2026-12-16",
  "changes": [
    "Une escouade peut avoir plusieurs adjoints, dans l’app comme sur le tableau de bord. Chacun peut utiliser les communications leaders et rassembler sa squad au briefing."
  ]
},
{
  "version": "0.31.0",
  "title": "Squads sur Discord et raccourcis",
  "date": "2026-12-12",
  "changes": [
    "Sur Discord, les Squad Leads choisissent leurs joueurs avec « Gérer mes joueurs ». À 20 h 30, les joueurs restants sont regroupés en infanterie sans chef, puis ajoutés à l’opération de 21 h.",
    "Les raccourcis acceptent les combinaisons de touches, comme Alt + 1 ou Ctrl + C.",
    "À 10 h, le bot supprime les anciennes squads temporaires avant d’envoyer les disponibilités. Les squads fixes sont conservées.",
    "Sur Discord, le bouton « En retard » signale une arrivée après 21 h, avec une heure estimée facultative. Les leaders peuvent sélectionner ces joueurs.",
    "Le tableau de bord du bot regroupe l’accueil, les rôles, les vocaux, les tickets, les compteurs et les messages. Les fonctions désactivées sont repliées ; les images peuvent être importées directement.",
    "La page web Escouades permet de créer les groupes et d’y déplacer les joueurs. Les vocaux temporaires ont un panneau complet et les tickets un historique consultable.",
    "Sur le tableau de bord du bot, coche « Rester connecté » pour garder ta session pendant 30 jours."
  ]
},
{
  "version": "0.30.0",
  "title": "Radio personnelle et réglages",
  "date": "2026-12-11",
  "changes": [
    "Crée tes liaisons radio pour appeler une ou plusieurs squads. Les touches restent enregistrées ; tu peux changer leurs destinataires chaque soir.",
    "Les touches de communication se règlent désormais dans Radio.",
    "Les réglages sont séparés par thème : voix, transmission, vidéo, sons, diagnostic et overlay."
  ]
},
{
  "version": "0.29.0",
  "title": "Raccourcis à la manette",
  "date": "2026-12-11",
  "changes": [
    "Les boutons de manette peuvent servir au push-to-talk, aux communications Leaders / Opération et aux raccourcis personnalisés. Configure-les dans Réglages → Raccourcis."
  ]
},
{
  "version": "0.28.0",
  "title": "Gestion des squads fixes",
  "date": "2026-12-10",
  "changes": [
    "Les chefs peuvent modifier leur squad fixe : postes, nombre de places, affectations et adjoint.",
    "Les salons textuels automatiques des squads sont retirés. Les discussions générales et les salons personnalisés restent accessibles.",
    "Sur Discord, les joueurs en attente apparaissent en haut du panneau et sont affectés dès qu’une squad propose leur poste.",
    "À 20 h 30, le bot regroupe les squads préparées dans une opération prévue pour 21 h.",
    "Les squads modifiées dans l’app restent visibles sur Discord avec leurs vrais membres, sans les remettre à tort en attente."
  ]
},
{
  "version": "0.27.0",
  "title": "Les soirées sur Discord",
  "date": "2026-12-10",
  "changes": [
    "Lie ton compte Discord dans Réglages → Mon compte pour participer aux soirées organisées par le bot.",
    "Les chefs créent leurs squads sur Discord en indiquant des quantités par rôle. Le bot affecte les inscrits jusqu’à 20 h 30.",
    "Le message quotidien regroupe toutes les squads avec leurs joueurs et les icônes de rôle.",
    "Le message de 10 h mentionne @everyone. L’aide pour lier son compte se trouve dans le bouton dédié."
  ]
},
{
  "version": "0.26.0",
  "title": "Une squad fixe et une temporaire",
  "date": "2026-12-09",
  "changes": [
    "Tu peux appartenir à une squad fixe et une temporaire, avec accès aux deux vocaux et un choix entre les deux dans « Ma squad »."
  ]
},
{
  "version": "0.25.0",
  "title": "Des squads mieux rangées",
  "date": "2026-12-09",
  "changes": [
    "Les squads fixes et temporaires ont chacune leur catégorie repliable, sur la page Escouades et dans la liste des salons.",
    "Les vocaux et textuels d’une squad suivent son opération. À la création d’une opération, les admins peuvent y inscrire plusieurs squads.",
    "Un petit insigne identifie les adjoints à côté de leur pseudo.",
    "Nouvelles icônes FOB, Tank / Driver et Pilote. Les choix Radio et Défense sont retirés."
  ]
},
{
  "version": "0.24.0",
  "title": "Squads et briefing",
  "date": "2026-12-09",
  "changes": [
    "Choix entre squad fixe, gérée par les admins, et squad temporaire à la création.",
    "Les adjoints peuvent rassembler leur squad au briefing et la faire revenir.",
    "Les admins peuvent rechercher et supprimer un compte depuis Réglages → Membres.",
    "L’affectation des postes propose une recherche et trie les joueurs par ordre alphabétique.",
    "Nouvelle icône pour le rôle Breacher.",
    "Le champ du chat se vide après un envoi réussi et les salons s’ouvrent sur les derniers messages.",
    "Les arrivées au briefing ne forcent plus la reconnexion des joueurs déjà présents."
  ]
},
{
  "version": "0.23.1",
  "title": "HEXAGONE jusque dans les fichiers",
  "date": "2026-12-05",
  "changes": [
    "Les composants audio, sauvegardes et fichiers de l’app portent désormais le nom HEXAGONE ou HEX. Tes comptes et réglages sont conservés."
  ]
},
{
  "version": "0.23.0",
  "title": "Vocal et affichage en jeu",
  "date": "2026-12-02",
  "changes": [
    "Affichage renforcé en arrière-plan pour éviter les gels de l’app et de l’overlay pendant le jeu.",
    "Les listes d’affectation et de gestion gardent leur sélection quand quelqu’un parle.",
    "Le ping vocal vers le serveur est affiché en bas à gauche.",
    "Un briefing vide se ferme automatiquement après un court délai, même si les squads n’ont pas quitté le briefing manuellement."
  ]
},
  {
    "version": "0.22.1",
    "title": "Avatars en couleur",
    "date": "2026-11-30",
    "changes": [
      "Une icône parmi dix couleurs pour les joueurs sans photo de profil. Chaque compte garde sa couleur, même après un changement de pseudo."
    ]
  },
  {
    "version": "0.22.0",
    "title": "Overlay déplaçable et liste des membres",
    "date": "2026-11-26",
    "changes": [
      "L’overlay se place librement : déplace-le depuis ses réglages, puis valide. Sa position est enregistrée.",
      "Le bouton Membres ouvre une colonne à droite avec les joueurs en ligne et hors ligne, classés par grade. Clique sur un joueur pour voir son profil.",
      "La gestion des membres est déplacée dans Réglages → Membres, pour les admins."
    ]
  },
  {
    "version": "0.21.3",
    "title": "Le briefing apparaît dans les vocaux",
    "date": "2026-11-25",
    "changes": [
      "Rassembler une squad fait apparaître le salon Briefing de l’opération dans la liste des vocaux, avec ses joueurs et un repère quand tu y es connecté.",
      "Les membres concernés et les admins peuvent le rejoindre d’un clic. Les admins peuvent aussi y déplacer des joueurs."
    ]
  },
  {
    "version": "0.21.2",
    "title": "Diagnostic et relance du son d’un joueur",
    "date": "2026-11-24",
    "changes": [
      "Le diagnostic vocal permet de vérifier le volume reçu de chaque joueur et les problèmes réseau. Le résultat peut être copié pour comparer deux auditeurs.",
      "Clic droit sur un joueur → Relancer son audio pour rétablir l’écoute sans quitter le vocal.",
      "Les erreurs de sortie audio sont mieux signalées."
    ]
  },
  {
    "version": "0.21.1",
    "title": "Les nouveautés à l’ouverture",
    "date": "2026-11-24",
    "changes": [
      "Une fenêtre présente les patchs manqués à la connexion. Sans nouvelle mise à jour, elle ne s’affiche pas.",
      "Une présentation de l’overlay apparaît une fois, avec un bouton pour ouvrir ses réglages. Son activation reste facultative."
    ]
  },
  {
    "version": "0.21.0",
    "title": "Une interface plus lisible",
    "date": "2026-11-24",
    "changes": [
      "Opérations plus compactes et cartes d’escouades réorganisées pour mieux voir les joueurs et les places libres.",
      "Les salons textuels se rangent par glisser-déposer, y compris ceux des squads. L’ordre est enregistré sur ton PC.",
      "Ajout d’animations discrètes et d’un indicateur pendant les actions en cours.",
      "Les mises à jour de la page conservent les brouillons, les médias et la position de lecture."
    ]
  },
  {
    "version": "0.20.0",
    "title": "Radio d’opération et gestion des squads",
    "date": "2026-11-23",
    "changes": [
      "Annonce générale devient Opération : seuls les joueurs d’une même opération s’entendent sur ce canal.",
      "Les leaders d’autres squads apparaissent dans l’overlay sous le nom de leur salon.",
      "Dans Ma squad, le bouton Connectée devient Déconnexion au survol. Le clic droit sur un vocal ouvre sa fiche ou ses réglages.",
      "Les admins peuvent préparer plusieurs squads sans les rejoindre et les glisser dans une opération. Les compositions vides restent disponibles.",
      "Les vocaux se rangent par glisser-déposer. L’ordre est enregistré sur ton PC.",
      "Réglages allégés, raccourcis renommés Push To Talk et Opération, code d’invitation simplifié. La déconnexion du compte reste dans Mon compte."
    ]
  },
  {
    "version": "0.19.0",
    "title": "Overlay vocal et volume à 300 %",
    "date": "2026-11-23",
    "changes": [
      "Ajout d’un overlay transparent avec le salon et ses joueurs. Les noms et les anneaux passent en bleu quand quelqu’un parle.",
      "Activation dans Voix & vidéo, avec choix de l’écran et du coin. L’overlay laisse passer les clics ; utilise le plein écran fenêtré en jeu.",
      "Le volume de sortie peut monter à 300 %, y compris pour le test micro et les notifications."
    ]
  },
  {
    "version": "0.18.1",
    "title": "Correction des périphériques audio",
    "date": "2026-11-21",
    "changes": [
      "Si un micro ou une sortie enregistrée n’est plus reconnu, l’app revient au périphérique Windows par défaut.",
      "Les échecs de connexion au vocal affichent un message lisible. Les clics répétés ne lancent plus plusieurs connexions.",
      "Le site et le téléchargement passent sur hexagone.lotus-order.fr. L’ancienne adresse continue de distribuer les mises à jour."
    ]
  },
  {
    "version": "0.18.0",
    "title": "Nouveau nom : HEXAGONE",
    "date": "2026-11-21",
    "changes": [
      "Nouveau nom, nouveau logo et couleurs bleues et rouges, dans l’app et sur le site.",
      "La mise à jour conserve les comptes, les messages et les réglages de l’installation existante."
    ]
  },
  {
    "version": "0.17.0",
    "title": "Vocaux plus lisibles et choix d’oreille",
    "date": "2026-10-20",
    "changes": [
      "Le chat et la liste des vocaux gardent leur position pendant les actions et les mises à jour.",
      "La barre de gauche laisse plus de place aux vocaux. Les salons textuels peuvent être repliés.",
      "Annonce générale est accessible à tous les joueurs connectés au vocal.",
      "Chaque canal peut être envoyé à gauche, à droite ou dans les deux oreilles depuis Voix & vidéo.",
      "L’icône Windows affiche un point blanc pour les messages non lus et rouge pour les mentions."
    ]
  },
  {
    "version": "0.16.2",
    "title": "Son des fenêtres et déplacements vocaux",
    "date": "2026-10-19",
    "changes": [
      "Le partage d’une fenêtre transmet le son du programme choisi, sur les versions compatibles de Windows. Le partage d’un écran entier peut transmettre tous les sons du PC.",
      "Un son confirme au diffuseur que son partage a démarré.",
      "Correction des déconnexions lors d’un déplacement admin. Un vocal interrompu tente aussi de se reconnecter automatiquement."
    ]
  },
  {
    "version": "0.16.1",
    "title": "Correction du raccourci ²",
    "date": "2026-10-19",
    "changes": [
      "La touche ² fonctionne pour le push-to-talk et les raccourcis personnalisés, même en arrière-plan. Les raccourcis déjà enregistrés restent utilisables."
    ]
  },
  {
    "version": "0.16.0",
    "title": "Qualité des partages et déplacements admin",
    "date": "2026-10-19",
    "changes": [
      "Prendre ce poste permet de changer de place dans sa squad sans la quitter.",
      "Infanterie devient Entry Frag, Sniper devient Recon et l’ancien Recon devient Breacher, avec une nouvelle icône.",
      "Choix de la qualité du partage : 480p, 720p, 1080p ou Source. Le son passe en stéréo avec une meilleure qualité.",
      "Les admins peuvent déplacer un joueur vers un autre vocal par glisser-déposer, sans changer sa squad.",
      "Un son annonce les nouveaux partages. Dans le chat, les messages ordinaires restent silencieux ; les mentions affichent un compteur jaune et jouent un son."
    ]
  },
  {
    "version": "0.15.5",
    "title": "Historique des mises à jour",
    "date": "2026-10-18",
    "changes": [
      "Tous les patchnotes sont consultables dans les réglages, sur le site et sur GitHub, avec les anciennes versions dépliables."
    ]
  },
  {
    "version": "0.15.4",
    "title": "Volume et options des streams",
    "date": "2026-10-18",
    "changes": [
      "Volume du stream réglable de 0 à 200 %, avec sourdine et atténuation pendant les conversations. Ces réglages restent personnels.",
      "Clic droit sur un stream pour arrêter de regarder, ouvrir le lecteur réduit ou passer en plein écran."
    ]
  },
  {
    "version": "0.15.3",
    "title": "Plein écran et partage plus fluide",
    "date": "2026-10-18",
    "changes": [
      "Plein écran corrigé, avec les commandes vocales accessibles et un bouton pour ouvrir un lecteur réduit flottant.",
      "Le partage d’écran vise désormais 720p à 30 FPS, selon le PC et la connexion."
    ]
  },
  {
    "version": "0.15.2",
    "title": "Choisir quoi partager",
    "date": "2026-10-18",
    "changes": [
      "Le choix du partage sépare les applications et les écrans entiers, avec des aperçus et une navigation au clavier."
    ]
  },
  {
    "version": "0.15.1",
    "title": "Rejoindre un vocal d’un clic",
    "date": "2026-10-17",
    "changes": [
      "Un clic sur le vocal de ta squad te connecte directement. L’accueil est ouvert à toute la team et les admins peuvent visiter les autres squads."
    ]
  },
  {
    "version": "0.15.0",
    "title": "Caméra, partage et modèles de squads",
    "date": "2026-10-17",
    "changes": [
      "Caméra et partage d’écran depuis le panneau vocal. Les autres joueurs cliquent sur le repère près du pseudo pour regarder.",
      "Ajout d’un diagnostic vocal dans Voix & vidéo.",
      "Les compositions d’escouades peuvent être enregistrées comme modèles, sans leurs joueurs.",
      "Raccourcis personnalisés : choisis une action, puis une touche clavier ou souris."
    ]
  },
  {
    "version": "0.14.2",
    "title": "Photos dans les vocaux",
    "changes": [
      "La photo de profil remplace le cercle plein près du pseudo. Son contour devient jaune pendant la parole, avec un badge si le micro ou le casque est coupé."
    ]
  },
  {
    "version": "0.14.1",
    "title": "Raccourcis souris",
    "changes": [
      "Les raccourcis acceptent les boutons de souris, y compris Souris 4 et 5, même lorsque l’app est en arrière-plan."
    ]
  },
  {
    "version": "0.14.0",
    "title": "Messages et gestion des membres",
    "changes": [
      "Les états micro coupé et casque coupé sont visibles par les autres joueurs.",
      "Clic droit sur un message pour répondre, réagir, copier ou épingler. Les admins peuvent aussi le supprimer.",
      "La page Membres est réservée aux admins. Ajout du grade permanent Squad leader, sans droit vocal supplémentaire.",
      "Un admin peut fournir un code temporaire pour réinitialiser un mot de passe oublié."
    ]
  },
  {
    "version": "0.13.1",
    "title": "Supprimer un salon textuel",
    "changes": [
      "Les admins peuvent supprimer un salon personnalisé depuis le clic droit, après confirmation. Les salons automatiques restent protégés."
    ]
  },
  {
    "version": "0.13.0",
    "title": "Alertes de mise à jour et connexion mémorisée",
    "changes": [
      "Le nom P.H.A.N.T.O.M apparaît en haut à droite.",
      "Un bouton Mise à jour disponible apparaît lorsqu’une version est publiée pendant que l’app tourne.",
      "La case Rester connecté mémorise la connexion sur ce PC pendant 30 jours. Une connexion sur un autre PC ferme la session précédente."
    ]
  },
  {
    "version": "0.12.1",
    "title": "Icônes de spécialités",
    "changes": [
      "Nouvelles icônes de spécialités inspirées de la référence Wardogs, dans les profils et près des pseudos. Launcher reçoit un lance-roquettes."
    ]
  },
  {
    "version": "0.12.0",
    "title": "Volume par joueur et profil",
    "changes": [
      "Clic droit sur un joueur pour régler son volume personnel de 0 à 300 %. Le choix est enregistré sur ton PC.",
      "La photo et la bannière se modifient en cliquant dessus. Les boutons de couleur du profil affichent la teinte choisie."
    ]
  },
  {
    "version": "0.11.0",
    "title": "Menus des salons et profils enrichis",
    "changes": [
      "Clic droit sur un salon textuel pour l’ouvrir, le modifier, le dupliquer ou l’épingler. Les modifications restent réservées aux admins.",
      "Les curseurs des réglages ne renvoient plus en haut de page.",
      "Le test micro permet de s’entendre dans la sortie choisie.",
      "Ajout d’une bannière, d’un dégradé et de deux spécialités au profil. L’icône principale apparaît avant le pseudo."
    ]
  },
  {
    "version": "0.10.0",
    "title": "Chat enrichi et navigation simplifiée",
    "changes": [
      "Les salons s’ouvrent directement au clic, sans boutons Vocaux / Textuels. Les joueurs connectés apparaissent sous leur vocal.",
      "Correction de l’animation latérale rejouée à chaque changement de page.",
      "Ajout des mentions @pseudo et @everyone, de la mise en forme des messages et d’un sélecteur d’émojis.",
      "Envoi d’images, GIF et vidéos avec le bouton +, par glisser-déposer ou par collage d’image."
    ]
  },
  {
    "version": "0.9.0",
    "title": "Salons textuels",
    "changes": [
      "Ajout du général, des annonces, des discussions privées de squad et des salons créés par les admins. Les messages sont conservés sur le serveur.",
      "Une présentation des salons sur le côté est disponible en essai, désactivable dans Réglages → Application.",
      "Le seuil du micro se règle directement sur la jauge, par clic ou glissement."
    ]
  },
  {
    "version": "0.8.1",
    "title": "Détection des micros faibles",
    "changes": [
      "Le seuil par défaut passe d’environ −35 à −48 dB pour capter les voix moins fortes. Il reste réglable, avec un indicateur du niveau détecté."
    ]
  },
  {
    "version": "0.8.0",
    "title": "Réglages et raccourcis",
    "changes": [
      "Réglages organisés en catégories, avec les profils audio Standard, Studio et Personnalisé.",
      "Pour choisir un raccourci, appuie sur la touche voulue puis sur Entrée.",
      "Les cartes de squad proposent de choisir un poste libre ou de rejoindre le vocal. Ajout d’un son quand on quitte un vocal.",
      "Logo et nom de l’app en jaune, avec le nom Wardogs Companion sur le site."
    ]
  },
  {
    "version": "0.7.0",
    "title": "Escouades et panneau vocal",
    "changes": [
      "Les opérations se créent depuis Escouades. La page Opérations séparée est retirée.",
      "Panneau vocal plus lisible, accueil visible et connexion depuis la carte de squad. Les admins visiteurs apparaissent dans la liste des joueurs.",
      "Choix d’une icône et d’une couleur à la création d’une squad."
    ]
  },
  {
    "version": "0.6.0",
    "title": "Installeur et mises à jour",
    "changes": [
      "L’app se télécharge en installeur Windows .exe et cherche les mises à jour au lancement. Les comptes et réglages sont conservés.",
      "Les mises à jour sont vérifiées avant installation. Cela ne remplace pas une signature reconnue par Windows."
    ]
  },
  {
    "version": "0.5.0",
    "title": "Périphériques et réglages vocaux",
    "changes": [
      "Choix du micro et de la sortie audio, avec les volumes d’entrée, de sortie et des différents canaux.",
      "Choix entre détection de voix et push-to-talk pour la squad et le briefing.",
      "Ajout de sons pour les connexions et les déplacements vocaux."
    ]
  },
  {
    "version": "0.4.0",
    "title": "Comptes partagés et vocal de team",
    "changes": [
      "Comptes, squads et opérations synchronisés entre les joueurs, avec inscription par code de team.",
      "Ajout du vocal de squad, du briefing, du réseau des leaders et des annonces, avec des raccourcis utilisables en jeu.",
      "Les chefs peuvent rassembler leur squad au briefing et la ramener dans son vocal. Les admins peuvent visiter les salons sans occuper de poste."
    ]
  },
  {
    "version": "0.1 à 0.3.1",
    "id": "prototypes",
    "title": "Premiers prototypes",
    "historical": true,
    "changes": [
      "Création des comptes locaux, des squads et des postes prédéfinis, avec un guide de première ouverture.",
      "Interface noire, grise et jaune, avec la police Inter et les icônes Lucide.",
      "Ajout des opérations, des inscriptions de squads et des profils avec photo et description.",
      "L’organisation sur le PC reste locale dans ces prototypes. Le vocal partagé et la synchronisation arrivent en 0.4.0."
    ]
  }
];
const escape=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export const releaseId=release=>'notes-'+(release.id||release.version.replaceAll('.','-'));
export function releaseNotesListHtml(releases,{openAll=false,idPrefix=''}={}){return releases.map((release,index)=>`<details class="patchnotes-release" id="${idPrefix}${releaseId(release)}" data-release="${escape(release.version)}" ${openAll||index===0?'open':''}><summary><span class="patchnotes-version">${escape(release.version)}</span><span class="patchnotes-title">${escape(release.title)}</span>${release.date?`<time datetime="${release.date}">${release.date.split('-').reverse().join('/')}</time>`:''}<span class="patchnotes-chevron" aria-hidden="true">⌄</span></summary><div class="patchnotes-content">${release.historical?'<p class="patchnotes-archive-note">Archives des premiers prototypes regroupées.</p>':''}<ul>${release.changes.map(change=>`<li>${escape(change)}</li>`).join('')}</ul></div></details>`).join('');}
export function releaseNotesHtml(installedVersion=''){
 return `<section class="patchnotes" aria-label="Historique des mises à jour"><div class="patchnotes-heading"><span class="patchnotes-eyebrow">HEXAGONE · WARDOGS COMPANION</span><h2>Notes de mise à jour</h2><p>Les nouveautés et corrections, des premiers prototypes à aujourd’hui.</p>${installedVersion?`<span class="patchnotes-installed">Version installée : ${escape(installedVersion)}</span>`:''}</div><p class="patchnotes-history">${escape(HISTORY_NOTE)}</p><div class="patchnotes-list">${releaseNotesListHtml(RELEASE_NOTES)}</div></section>`;
}
export function releaseNotesMarkdown(){return `# Notes de mise à jour HEXAGONE\n\n${HISTORY_NOTE}\n\n[Application et téléchargement](https://hexagone.lotus-order.fr/) · [Historique sur le site](https://hexagone.lotus-order.fr/patchnotes/)\n\n${RELEASE_NOTES.map(release=>`## ${release.version} — ${release.title}${release.date?' ('+release.date+')':''}\n\n${release.changes.map(change=>'- '+change).join('\n')}`).join('\n\n')}\n`;}
