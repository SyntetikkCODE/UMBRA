// Shared, player-facing history for the app, website and GitHub changelog.
// Early prototypes are grouped because their individual release logs were not retained.
export const HISTORY_NOTE='Historique reconstitué à partir des archives et des versions conservées. Les prototypes 0.1 à 0.3.1 sont regroupés ; les versions suivantes sont détaillées séparément. Les notes décrivent les changements de chaque époque, pas uniquement le fonctionnement actuel.';
export const RELEASE_NOTES=[
 {version:'0.22.1',title:'Avatars par défaut en couleur',date:'2026-11-30',changes:[
  'Les joueurs sans photo de profil ont désormais une icône sur fond coloré, issue d’une palette de dix couleurs.',
  'La couleur est liée au compte : elle reste identique après un redémarrage ou un changement de pseudo, dans les vocaux, les membres, les profils, les messages et l’overlay.',
  'Les photos de profil choisies restent affichées. En retirant une photo, le joueur retrouve sa couleur par défaut ; les anneaux de parole et les indications de sourdine sont conservés.'
 ]},
 {version:'0.22.0',title:'Placement libre de l’overlay et liste des membres',date:'2026-11-26',changes:[
  'Dans Réglages → Voix & vidéo → Overlay vocal, Déplacer librement permet de glisser l’overlay puis de valider sa position. Annuler conserve le placement précédent. Les quatre coins restent disponibles.',
  'La position est conservée sur ce PC et ajustée aux limites de l’écran. Après le placement, l’overlay retrouve son fond transparent et laisse passer les clics.',
  'Le bouton Membres en haut à droite ouvre ou ferme une colonne avec les personnes en ligne et hors ligne, regroupées par grade : admins, commandants, squad leaders et membres.',
  'La colonne affiche les photos, les spécialités et le salon vocal actuel. Un clic ouvre le profil ; le clic droit conserve les options du joueur. L’ouverture et les groupes repliés sont mémorisés par compte et serveur.',
  'La présence suit la connexion à l’app, même sans vocal. En cas de perte du serveur, elle est indiquée comme indisponible. La gestion des membres se trouve désormais dans Réglages → Membres, réservée aux admins.'
 ]},
 {version:'0.21.3',title:'Salon de briefing visible dans les vocaux',date:'2026-11-25',changes:[
  'Rassembler une squad fait apparaître un salon Briefing · nom de l’opération dans l’arborescence, au-dessus des squads de cette opération.',
  'Les joueurs présents au briefing sont regroupés sous ce salon, avec leur activité vocale. Ils ne restent plus affichés simultanément sous leur vocal de squad.',
  'Le salon est mis en évidence avec la mention Connecté quand tu y es. L’arborescence le rend visible à ton arrivée, sans déplacer la page centrale. Son compteur suit les joueurs présents ; il disparaît à la fin du briefing.',
  'Les membres des squads rassemblées et les admins peuvent rejoindre le briefing par clic. Les admins peuvent aussi y déplacer un joueur par glisser-déposer.'
 ]},
 {version:'0.21.2',title:'Diagnostic de réception et relance audio par joueur',date:'2026-11-24',changes:[
  'Dans Réglages → Voix & vidéo → Diagnostic vocal, Analyser la réception mesure les voix par joueur et canal, le gain appliqué, les erreurs de sortie et les pertes réseau. Faites parler les joueurs concernés pendant la mesure.',
  'Le diagnostic se copie pour comparer deux auditeurs. Aucun son n’est enregistré et rien n’est envoyé automatiquement ; les mesures s’arrêtent avant le volume Windows et le casque.',
  'Clic droit sur un joueur → Relancer son audio reconstruit uniquement sa lecture sur les canaux vocaux reçus. Le vocal et les autres joueurs restent connectés ; les volumes, choix d’oreille et préférences sont conservés.',
  'Les échecs de sélection d’une sortie audio et les lectures bloquées sont signalés pour le joueur concerné, au lieu d’être ignorés. La sortie est sélectionnée avant de démarrer la lecture.'
 ]},
 {version:'0.21.1',title:'Nouveautés à la connexion et découverte de l’overlay',date:'2026-11-24',changes:[
  'À la connexion, une fenêtre centrale regroupe les patchs publiés depuis la dernière version consultée, y compris si plusieurs mises à jour ont été sautées. Sans nouveauté, elle ne s’affiche pas.',
  'Une présentation de l’overlay vocal apparaît une seule fois par compte sur ce PC, avec un accès direct à ses réglages. L’activation reste facultative.',
  'Les fenêtres se présentent après le guide de première ouverture et ne se superposent pas. Leur lecture est mémorisée séparément pour chaque compte et serveur.',
  'Lors du premier passage depuis l’ajout de ce suivi, seuls les patchnotes de la version installée sont présentés ; les anciens clients ne mémorisaient pas la dernière version lancée.'
 ]},
 {version:'0.21.0',title:'Interface plus compacte et salons plus réactifs',date:'2026-11-24',changes:[
  'Les opérations affichent un en-tête compact avec leurs effectifs. Le serveur, l’horaire, les consignes et les outils de gestion se retrouvent dans Détails ; les escouades restent visibles en dessous.',
  'Cartes d’escouades restructurées : noms et effectifs plus lisibles, postes disponibles regroupés, accès rapide au vocal et menu de gestion discret.',
  'Les salons textuels, y compris ceux des escouades, se rangent par glisser-déposer. L’ordre est personnel, conservé par compte et serveur sur ce PC ; les salons épinglés restent en tête et se rangent entre eux.',
  'Le glisser-déposer indique la position d’insertion et anime le déplacement des voisins. Les menus, détails et arrivées ou départs en vocal utilisent des animations courtes, désactivées avec la réduction des animations de Windows.',
  'Les actions en attente affichent un retour immédiat sur le bouton utilisé. Les anneaux et pseudos vocaux changent progressivement de couleur.',
  'Les synchronisations mettent à jour les éléments modifiés au lieu de remplacer toute l’interface. Les listes, discussions, brouillons, médias et positions de lecture sont conservés ; les éléments de l’overlay restent également en place pendant la prise de parole.'
 ]},
 {version:'0.20.0',title:'Radio opération et gestion des escouades',date:'2026-11-23',changes:[
  'Les leaders extérieurs apparaissent dans l’overlay sous le nom de leur salon, séparément des joueurs de ton vocal.',
  'Annonce générale devient Opération : seuls les joueurs des escouades inscrites à la même opération s’entendent. Ce canal suit l’inscription de ton escouade, y compris dans l’accueil. Sans opération, il est désactivé.',
  'Dans Ma squad, le bouton Connectée devient Déconnexion en rouge au survol. Un clic quitte le vocal sans quitter l’escouade.',
  'Clic droit sur un vocal pour ouvrir ou modifier son escouade. L’ordre des vocaux se personnalise par glisser-déposer dans chaque catégorie et reste enregistré sur ton PC.',
  'Les admins peuvent préparer plusieurs escouades sans les rejoindre. Elles conservent leurs places ; le premier joueur qui les rejoint devient chef. Le dernier membre peut partir en laissant la composition disponible.',
  'Les admins peuvent glisser une carte d’escouade dans une opération ou vers les escouades libres, sans intervention du chef.',
  'Descriptions des réglages allégées. Raccourcis renommés Push To Talk et Opération. La déconnexion du compte reste uniquement dans Réglages → Mon compte.',
  'Code d’invitation de la team simplifié.'
 ]},
 {version:'0.19.0',title:'Overlay vocal et sortie audio à 300 %',date:'2026-11-23',changes:[
  'Nouvel overlay vocal à activer dans Réglages → Voix & vidéo : seulement le nom du salon et ses joueurs en dessous, sans panneau de fond. Tous les joueurs restent visibles ; leur pseudo et l’anneau de leur photo passent en bleu lorsqu’ils parlent. Les communications leaders et annonces écoutées sont aussi signalées, même quand HEXAGONE est réduit.',
  'Choisis l’un des quatre coins et l’écran d’affichage, avec un aperçu de cinq secondes. L’overlay laisse passer les clics, ne prend pas le focus et se masque à la déconnexion. Pour le jeu, utilise le plein écran fenêtré ; le plein écran exclusif n’est pas pris en charge.',
  'Le volume de sortie peut monter jusqu’à 300 %, avec une amplification effective du son reçu. Les volumes par joueur et par stream, l’atténuation et les choix d’oreille continuent de s’appliquer.',
  'Le retour du test micro et les sons de notification prennent également en charge le volume de sortie amplifié. Les réglages existants restent inchangés et l’overlay est désactivé par défaut.'
 ]},
 {version:'0.18.1',title:'Connexion vocale et périphériques audio',date:'2026-11-21',changes:[
  'Si un microphone ou une sortie mémorisée n’est plus reconnu après une mise à jour ou un changement de matériel, l’application retrouve automatiquement le périphérique Windows par défaut et enregistre ce choix. Les volumes et traitements audio sont conservés.',
  'Les erreurs de microphone sans texte sont remplacées par une explication lisible : autorisation refusée, microphone absent, occupé ou réglages incompatibles. Le message de connexion reste visible dans la barre vocale, même après la disparition de la notification.',
  'L’état Connexion apparaît dès le clic, y compris pendant la demande d’accès au salon. Plusieurs clics pendant cette demande ne lancent plus plusieurs connexions à la suite.',
  'Le test du microphone dans Voix & vidéo récupère également les anciens identifiants de périphériques devenus invalides.',
  'Le site officiel et le téléchargement passent sur hexagone.lotus-order.fr. L’ancienne adresse redirige vers le nouveau site et continue de distribuer les mises à jour aux installations existantes.'
 ]},
 {version:'0.18.0',title:'UMBRA devient HEXAGONE',date:'2026-11-21',changes:[
  'Nouveau nom HEXAGONE, nouveau logo fourni par la structure et nouvelles icônes Windows, dans l’application et sur le téléchargement.',
  'Les accents jaunes laissent place à une identité bleue et rouge sur une base gris/noir : boutons, navigation, activité vocale, mentions et réglages.',
  'La mise à jour reprend l’installation existante : comptes, connexion mémorisée, messages, périphériques, raccourcis et préférences restent conservés.',
  'Le nom de la structure devient HEXAGONE dans les écrans de connexion, la navigation et les indications de l’application. L’historique des versions UMBRA reste consultable.'
 ]},
 {version:'0.17.0',title:'Salons plus lisibles et écoute par oreille',date:'2026-10-20',changes:[
  'La position de lecture est conservée dans les discussions, les pages et la liste des vocaux pendant les synchronisations et les actions. Le chargement d’anciens messages garde le message lu à la même hauteur ; les nouveaux messages suivent le bas uniquement si tu y étais déjà.',
  'La navigation et les commandes du bas de la barre latérale sont regroupées pour laisser davantage de hauteur aux vocaux et à leurs joueurs. Les salons textuels peuvent être repliés. Les boutons de salons dupliqués au-dessus du chat et les animations rejouées à chaque actualisation sont retirés.',
  'Tous les joueurs connectés au vocal peuvent parler dans Annonce générale avec leur touche push-to-talk, même sans grade ni escouade. Le réseau des leaders conserve ses droits propres.',
  'Réglages → Voix & vidéo → Transmission & écoute : choisir Deux oreilles, Gauche uniquement ou Droite uniquement séparément pour Squad / briefing, Leaders et Annonce générale. Les choix restent sur ton PC, s’appliquent en direct et conservent le son stéréo des partages d’écran.',
  'L’icône UMBRA dans la barre des tâches Windows affiche une pastille blanche pour les messages non lus, rouge pour une mention personnelle ou @everyone. La pastille suit les salons encore non lus et disparaît après leur lecture ou la déconnexion du compte.'
 ]},
 {version:'0.16.2',title:'Son de l’application partagée',date:'2026-10-19',changes:[
  'Quand tu partages une fenêtre avec le son, seul le programme sélectionné est transmis. Plusieurs fenêtres d’un même programme peuvent partager leur son. Sur une version de Windows incompatible, le partage de fenêtre reste disponible sans son.',
  'Le partage d’un écran entier conserve l’option de transmettre tous les sons du PC. La case audio est remise à zéro au changement d’onglet pour confirmer le nouveau périmètre.',
  'Un son de confirmation est maintenant joué pour le diffuseur après le lancement réussi du partage, en plus de l’alerte reçue par les autres joueurs. Les réglages de notification et de sortie audio sont respectés.',
  'La capture du son de l’application s’arrête avec le partage, le changement de vocal, la fermeture de la fenêtre ou de l’app. Si elle échoue, aucun remplacement par le son global du PC n’est effectué.',
  'Déplacements administrateurs : l’arrivée d’un joueur ne recrée plus le salon de destination et laisse les membres présents connectés. Une reconnexion automatique restaure aussi un vocal coupé sans demander de cliquer sur Connexion.'
 ]},
 {version:'0.16.1',title:'Raccourci ² sur clavier français',date:'2026-10-19',changes:[
  'Correction de la touche ² des claviers AZERTY français : son code Windows est maintenant correctement reconnu pour le push-to-talk et les actions personnalisées, y compris en arrière-plan.',
  'Les raccourcis ² déjà enregistrés sont pris en charge grâce au libellé mémorisé, sans devoir les recréer. Les appuis répétés ne déclenchent pas plusieurs bascules et le relâchement arrête la transmission.',
  'Les conflits entre touches aboutissant au même raccourci Windows sont refusés avant l’enregistrement. Aucun redémarrage du serveur vocal n’est nécessaire pour cette mise à jour.'
 ]},
 {version:'0.16.0',title:'Partages, déplacements vocaux et notifications',date:'2026-10-19',changes:[
  'Dans Mon escouade, Prendre ce poste permet de rejoindre une place libre sans quitter sa squad. Le poste précédent est libéré ; les responsabilités de chef ou d’adjoint et le vocal sont conservés.',
  'Les rôles sont renommés : Infanterie devient Entry Frag, Sniper devient Recon et l’ancien Recon devient Breacher, avec une nouvelle icône. Les affectations et spécialités existantes restent associées au bon rôle.',
  'Le diffuseur choisit 480p, 720p, 1080p ou Source avant de lancer son partage. Le choix est mémorisé sur le PC ; Source conserve la définition native et chaque profil cible 30 FPS selon les ressources disponibles.',
  'Le son du partage utilise un profil stéréo à 128 kbit/s, sans traitement de microphone ni coupure d’encodage dans les silences, à la place du profil voix à 24 kbit/s. Les volumes et l’atténuation personnels restent réglables.',
  'Une notification sonore annonce le démarrage du partage d’un autre joueur dans le salon vocal actuel, même sans regarder son stream. Les réglages de sons, la sortie et le casque coupé sont respectés.',
  'Les admins peuvent glisser un joueur connecté depuis la liste sous son vocal vers une autre escouade ou l’accueil. Le déplacement vocal conserve son escouade et son poste ; une escouade en briefing conduit à ce briefing.',
  'Un message textuel ordinaire non lu affiche un petit point blanc, sans son. Une mention personnelle ou @everyone affiche un compteur jaune et joue un son pour ses destinataires, selon leurs réglages de notifications.'
 ]},
 {version:'0.15.5',title:'Tout l’historique des mises à jour',date:'2026-10-18',changes:[
  'Nouvelle rubrique Notes de mise à jour dans les réglages, accessible à tous les membres et lisible hors connexion.',
  'Historique publié sur le site UMBRA et dans le fichier CHANGELOG du dépôt GitHub.',
  'Une source commune maintient les trois présentations cohérentes ; les anciennes versions restent consultables en dépliant leur fiche.'
 ]},
 {version:'0.15.4',title:'Volume et options du partage d’écran',date:'2026-10-18',changes:[
  'Volume du stream de 0 à 200 % et sourdine sous la vidéo, indépendants du volume du micro du joueur.',
  'Menu au clic droit : arrêter de regarder, rendre muet, ouvrir le lecteur réduit, passer en plein écran et réinitialiser le son.',
  'Atténuation du stream pendant les conversations, avec interrupteur et force réglable. Le son du partage seul ne déclenche pas la baisse.',
  'Préférences d’écoute mémorisées sur le PC, par joueur, compte et serveur. Menu utilisable au clavier et en plein écran.'
 ]},
 {version:'0.15.3',title:'Plein écran, lecteur réduit et fluidité',date:'2026-10-18',changes:[
  'Correction du plein écran et remplacement du bouton Agrandir par des icônes Plein écran et Lecteur réduit.',
  'Commandes micro, casque, caméra, partage et déconnexion accessibles en plein écran ; sortie par le bouton ou Échap.',
  'Lecteur réduit flottant conservé pendant la navigation et fermé à l’arrêt du flux ou au changement de vocal.',
  'Partage d’écran ciblant 720p à 30 FPS au lieu de 15, avec un débit adapté et priorité à la fluidité. La cadence réelle dépend du PC et du réseau.'
 ]},
 {version:'0.15.2',title:'Choisir une application ou un écran entier',date:'2026-10-18',changes:[
  'Sélecteur de partage séparé en Applications et Écran entier, avec Applications affiché par défaut.',
  'Choix explicite d’une source avant de partager. Changer d’onglet efface la sélection précédente ; annuler ne démarre aucune capture.',
  'Navigation du sélecteur au clavier et vignettes des sources disponibles.'
 ]},
 {version:'0.15.1',title:'Rejoindre les vocaux en un clic',date:'2026-10-17',changes:[
  'Un clic gauche sur son salon vocal connecte directement, sans ouvrir un panneau puis cliquer sur Connexion.',
  'Les admins peuvent visiter tous les vocaux d’escouades en un clic sans occuper de poste.',
  'L’accueil vocal est ouvert à toute la team, y compris aux membres déjà inscrits dans une escouade.',
  'Cliquer une escouade sans droit vocal ouvre uniquement ses informations ; l’appartenance à sa squad est conservée lors d’une visite à l’accueil.'
 ]},
 {version:'0.15.0',title:'Caméra, partage d’écran et outils de préparation',date:'2026-10-17',changes:[
  'Caméra et partage d’écran dans le panneau vocal en bas à gauche. Chaque membre du salon peut publier son propre flux.',
  'Indicateurs caméra et En direct près du pseudo ; les autres joueurs choisissent le flux qu’ils souhaitent regarder.',
  'Arrêt des captures à la déconnexion ou au déplacement vers un autre vocal.',
  'Diagnostic vocal simple dans Voix & vidéo : connexion, périphériques, qualité réseau, niveau et état de transmission.',
  'Modèles d’escouades réutilisables avec postes, icône et couleur, sans copier les membres.',
  'Raccourcis personnalisés : choisir une action puis une touche clavier ou souris pour le micro, le son, la caméra, le partage, les réglages ou la déconnexion.'
 ]},
 {version:'0.14.2',title:'Photos de profil et activité vocale',changes:[
  'La photo de profil apparaît dans un cercle agrandi à gauche du pseudo.',
  'Le contour gris devient jaune pendant la parole, sans halo ni remplissage qui masque la photo.',
  'Micro ou casque coupé restent visibles dans un badge sur le portrait. Sans photo, une silhouette neutre est utilisée.',
  'Affichage harmonisé dans les escouades, Mon escouade, les briefings, l’accueil et les listes de membres.'
 ]},
 {version:'0.14.1',title:'Raccourcis avec les boutons de souris',changes:[
  'Les raccourcis vocaux acceptent clic gauche, clic droit, clic molette, Souris 4 et Souris 5.',
  'Capture du bouton choisi dans les réglages, validation avec Entrée ou Enregistrer, annulation avec Échap et refus des doublons.',
  'Maintien et relâchement suivis lorsque l’app est en arrière-plan. La transmission est suspendue pendant la modification du raccourci.'
 ]},
 {version:'0.14.0',title:'Messages, états vocaux et administration',changes:[
  'Les autres joueurs voient un micro barré en cas de mute et un casque barré lorsque le son est coupé ; le casque est prioritaire.',
  'Clic droit sur un message : Répondre, Ajouter une réaction, Copier le texte et Épingler ; les admins peuvent aussi supprimer le message après confirmation.',
  'Réponses liées au message d’origine, compteurs de réactions et liste des messages épinglés du salon.',
  'Page Membres réservée aux admins. Ajout du grade permanent Squad leader, attribué par les admins et purement visuel.',
  'Récupération du mot de passe avec un code temporaire à usage unique créé par un admin. Les anciennes sessions sont invalidées après réinitialisation.'
 ]},
 {version:'0.13.1',title:'Suppression des salons textuels',changes:[
  'Option Supprimer le salon dans le menu au clic droit, réservée aux admins et aux salons personnalisés.',
  'Confirmation avant suppression des messages et fichiers. Les salons automatiques général, annonces et escouades sont protégés.',
  'Suppression synchronisée chez les autres membres et retour vers un salon accessible si nécessaire.'
 ]},
 {version:'0.13.0',title:'P.H.A.N.T.O.M, alertes et connexion mémorisée',changes:[
  'Nom de la team P.H.A.N.T.O.M affiché en haut à droite, y compris sur la connexion.',
  'Bouton jaune Mise à jour disponible lorsqu’une nouvelle version paraît pendant que l’app est ouverte. L’installation et le redémarrage demandent une action du joueur.',
  'Case Rester connecté : session mémorisée sur ce PC pendant 30 jours, protégée par Windows, sans enregistrer le mot de passe.',
  'Déconnexion et connexion sur un autre PC révoquent la session précédente.'
 ]},
 {version:'0.12.1',title:'Nouvelles icônes de spécialités',changes:[
  'Symboles redessinés à partir de la référence Wardogs fournie pour Infanterie, Medic, Builders, Pilote et Driver.',
  'Recon conserve les jumelles ; Sniper reprend la mire ; Launcher reçoit un lance-roquettes ; Libre conserve son cercle en pointillés.',
  'Icônes utilisées dans le choix des spécialités, les profils et à gauche des pseudos, sans changer les rôles déjà enregistrés.'
 ]},
 {version:'0.12.0',title:'Volume individuel et édition directe du profil',changes:[
  'Clic droit sur un joueur pour ouvrir son profil ou régler son volume personnel de 0 à 300 %.',
  'Volume individuel mémorisé sur le PC, par compte et serveur, avec réinitialisation à 100 %. Les autres joueurs ne sont pas affectés.',
  'Photo et bannière modifiables en cliquant directement dessus ; retrait des boutons supplémentaires sous les images.',
  'Les sélecteurs de couleurs du dégradé affichent la couleur choisie et son code.'
 ]},
 {version:'0.11.0',title:'Gestion des salons, test micro et profils enrichis',changes:[
  'Menu au clic droit sur un salon : ouvrir, modifier, dupliquer et épingler en haut. Les droits de modification restent réservés aux admins.',
  'Renommage, description et réglages des salons personnalisés ; duplication sans reprendre les messages ni les fichiers.',
  'Les curseurs des réglages ne reconstruisent plus la page : le défilement et le focus sont conservés.',
  'Retour audio du test micro dans la sortie sélectionnée. La transmission à la team est suspendue pendant le test.',
  'Bannière, dégradé à deux couleurs, spécialités principale et secondaire dans le profil. L’icône de spécialité principale précède le pseudo.'
 ]},
 {version:'0.10.0',title:'Navigation directe et chat enrichi',changes:[
  'Retrait des boutons Vocaux / Textuels : cliquer un salon textuel ouvre la discussion, cliquer une escouade ouvre son panneau vocal.',
  'Correction de l’animation latérale rejouée à chaque changement de page ; affichage des joueurs connectés sous les vocaux.',
  'Mentions @pseudo et @everyone, pings et indicateurs de messages non lus.',
  'Mise en forme des messages : gras, italique, souligné, barré, titres, listes, citations, spoilers et blocs de code avec coloration.',
  'Sélecteur d’émojis et envoi d’images, GIF et vidéos par bouton +, glisser-déposer ou collage d’image. Les médias suivent les droits du salon.'
 ]},
 {version:'0.9.0',title:'Salons textuels et nouvelle présentation en essai',changes:[
  'Ajout du général, des annonces, du texte privé d’escouade et de salons personnalisés créés par les admins.',
  'Messages synchronisés et conservés sur le serveur. Entrée envoie ; Maj + Entrée ajoute une ligne.',
  'Présentation latérale des escouades et salons après avoir rejoint une squad, avec animation courte et respect de la réduction des animations.',
  'Option dans Réglages → Application pour désactiver la présentation expérimentale sans supprimer les messages.',
  'Réglage manuel de la gate directement sur la jauge du microphone, par clic, glissement ou clavier.'
 ]},
 {version:'0.8.1',title:'Meilleure détection des microphones faibles',changes:[
  'Seuil de détection par défaut abaissé d’environ −35 dB à −48 dB pour éviter de devoir parler trop fort.',
  'Sensibilité réglable de −65 à −20 dB, avec niveau mesuré et indications Voix détectée / Sous le seuil.',
  'Détection effectuée après le volume d’entrée : augmenter le gain aide aussi à ouvrir la gate. Les modifications s’appliquent au vocal déjà connecté.'
 ]},
 {version:'0.8.0',title:'Réglages organisés et raccourcis capturés',changes:[
  'Réglages répartis entre Voix & vidéo, Raccourcis, Mon compte et Application.',
  'Choix d’une touche en appuyant dessus puis Entrée, avec annulation et détection des doublons, à la place d’une liste déroulante.',
  'Profils audio Standard, Studio et Personnalisé pour la réduction du bruit, l’écho et le gain automatique. Krisp n’est pas intégré.',
  'Cartes d’escouades : Rejoindre avec choix d’un poste libre, ou Connexion qui devient Connectée une fois en vocal.',
  'Sons de départ du vocal, marque UMBRA jaune et nom Wardogs Companion harmonisés sur le site et dans l’app.'
 ]},
 {version:'0.7.0',title:'Escouades et panneau vocal plus clairs',changes:[
  'Création et gestion des opérations depuis Escouades ; retrait de la page Opérations séparée et de son affichage dans Mon escouade.',
  'Liste unique des membres de la squad et des admins visiteurs, sans compter les visiteurs dans l’effectif.',
  'Accueil vocal visible et connexion à son vocal depuis la carte de squad.',
  'Panneau vocal enrichi : connexion, destination de parole, activité et états micro/casque.',
  'Choix d’une icône et d’une couleur discrète pour chaque escouade.'
 ]},
 {version:'0.6.0',title:'Installeur Windows et mises à jour automatiques',changes:[
  'Remplacement du téléchargement portable par un installeur Windows .exe, avec raccourcis Bureau et menu Démarrer.',
  'Recherche et installation des mises à jour au lancement, avec conservation des comptes et réglages.',
  'Vérification manuelle et installation au choix depuis les réglages ; une erreur de mise à jour laisse démarrer la version actuelle.',
  'Contrôle de l’intégrité des mises à jour par un manifeste signé. Cette protection est distincte d’une signature Windows reconnue de l’installeur.'
 ]},
 {version:'0.5.0',title:'Périphériques, volumes et notifications vocales',changes:[
  'Choix d’un microphone précis et du casque ou des haut-parleurs ; actualisation des périphériques et retour au défaut Windows en cas de débranchement.',
  'Réglages des volumes d’entrée, de sortie, de squad, de leaders et des notifications.',
  'Choix entre détection de voix et push-to-talk pour la squad et le briefing ; leaders et annonces restent en push-to-talk.',
  'Sons de confirmation de connexion, d’arrivée d’un membre et de déplacement entre squads ou briefing.'
 ]},
 {version:'0.4.0',title:'Comptes partagés et véritable vocal de team',changes:[
  'Organisation synchronisée entre les joueurs : comptes de la team, escouades et opérations hébergés sur un serveur partagé.',
  'Vocal de squad ou briefing, réseau leaders et annonces du commandement, avec accès selon les responsabilités.',
  'Raccourcis vocaux globaux pour communiquer lorsque le jeu est au premier plan.',
  'Les chefs peuvent rassembler les membres connectés dans le briefing d’une opération puis les ramener dans leur vocal.',
  'Présence et activité vocale réelles, visites admin sans occuper de poste, inscription avec le code de la team.'
 ]},
 {version:'0.1 à 0.3.1',id:'prototypes',title:'Premiers prototypes et organisation locale',historical:true,changes:[
  'Premier prototype Windows d’organisation des escouades et de leurs postes, avec préparation des réseaux squad, leaders et commandement.',
  'Refonte sobre noir, gris et jaune ; police Inter et icônes Lucide embarquées.',
  'Création de comptes locaux et guide de première ouverture. Retrait des profils et effectifs de démonstration.',
  'Postes prédéfinis à la création et à la modification : Infanterie, Medic, Pilote, Builders, Recon, Sniper, Driver, Launcher, Libre et Autre.',
  'Opérations avec description, type, serveur et horaire ; inscriptions des squads, regroupement des cartes sous leur opération et correction du passage d’une opération à une autre.',
  'Profils avec photo et description, indicateurs d’activité et présentation simplifiée des membres et postes.',
  'Ces prototypes conservent l’organisation sur le PC : le vocal partagé et la synchronisation entre joueurs arrivent en 0.4.0.'
 ]}
];
const escape=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export const releaseId=release=>'notes-'+(release.id||release.version.replaceAll('.','-'));
export function releaseNotesListHtml(releases,{openAll=false,idPrefix=''}={}){return releases.map((release,index)=>`<details class="patchnotes-release" id="${idPrefix}${releaseId(release)}" data-release="${escape(release.version)}" ${openAll||index===0?'open':''}><summary><span class="patchnotes-version">${escape(release.version)}</span><span class="patchnotes-title">${escape(release.title)}</span>${release.date?`<time datetime="${release.date}">${release.date.split('-').reverse().join('/')}</time>`:''}<span class="patchnotes-chevron" aria-hidden="true">⌄</span></summary><div class="patchnotes-content">${release.historical?'<p class="patchnotes-archive-note">Archives des premiers prototypes regroupées.</p>':''}<ul>${release.changes.map(change=>`<li>${escape(change)}</li>`).join('')}</ul></div></details>`).join('');}
export function releaseNotesHtml(installedVersion=''){
 return `<section class="patchnotes" aria-label="Historique des mises à jour"><div class="patchnotes-heading"><span class="patchnotes-eyebrow">HEXAGONE · WARDOGS COMPANION</span><h2>Notes de mise à jour</h2><p>Les nouveautés et corrections, des premiers prototypes à aujourd’hui.</p>${installedVersion?`<span class="patchnotes-installed">Version installée : ${escape(installedVersion)}</span>`:''}</div><p class="patchnotes-history">${escape(HISTORY_NOTE)}</p><div class="patchnotes-list">${releaseNotesListHtml(RELEASE_NOTES)}</div></section>`;
}
export function releaseNotesMarkdown(){return `# Notes de mise à jour HEXAGONE\n\n${HISTORY_NOTE}\n\n[Application et téléchargement](https://hexagone.lotus-order.fr/) · [Historique sur le site](https://hexagone.lotus-order.fr/patchnotes/)\n\n${RELEASE_NOTES.map(release=>`## ${release.version} — ${release.title}${release.date?' ('+release.date+')':''}\n\n${release.changes.map(change=>'- '+change).join('\n')}`).join('\n\n')}\n`;}
