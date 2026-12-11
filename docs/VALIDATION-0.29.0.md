# HEXAGONE 0.29.0 — raccourcis manette

## Utilisation

Dans Réglages → Raccourcis, ouvrir le raccourci, appuyer sur le bouton de la manette et confirmer avec Entrée. Les trois communications et toutes les actions personnalisées acceptent ces boutons. Les raccourcis restent actifs pendant la connexion au vocal, comme ceux du clavier et de la souris.

Le lecteur Windows fonctionne dans un processus natif indépendant de l'affichage : une fenêtre masquée, réduite ou sans focus ne suspend pas la lecture. Il utilise XInput pour les boutons, croix, clics de sticks et gâchettes des contrôleurs compatibles ; WinMM fournit les boutons et la croix des autres joysticks exposés par Windows. Les axes analogiques des sticks ne sont pas des raccourcis. Les contrôleurs non exposés par ces deux interfaces ne sont pas garantis.

Le lecteur ne démarre que pendant une capture de raccourci ou lorsqu'un raccourci manette est utilisé en vocal. Plusieurs manettes partagent les mêmes noms de boutons ; les appuis sont fusionnés sans relâcher une touche encore maintenue sur une autre manette. Les boutons déjà enfoncés au branchement ou au démarrage doivent être relâchés avant de pouvoir agir. La disparition du périphérique, la sortie du lecteur, son absence de réponse ou l'arrêt du vocal libèrent les communications. Le lecteur redémarre automatiquement après une panne. Les gâchettes utilisent deux seuils pour éviter les oscillations.

L'exécutable natif existant reçoit un mode `--gamepad`, sans nouveau pilote ni dépendance. Sa source MIT est fournie avec les licences de l'installation. Les échanges IPC conservent le contrôle d'origine et nécessitent une session pour démarrer la capture.

## Vérification

- 257 tests automatisés réussis, dont les régressions clavier/souris/². Les nouveaux tests couvrent les libellés, conflits, trames partielles et invalides, répétitions, maintien, relâchement, panne, délai de surveillance, reprise et nettoyage.
- Compilation et exécution Windows du décodeur natif : tailles des structures, boutons XInput, deux seuils des gâchettes, bouton 32, diagonales, centrage et armement au branchement. Le processus réel émet deux trames valides puis se ferme à la fermeture de son entrée.
- Trois clients Electron avec profils isolés sur l'écran de droite : capture des boutons LB/RB/RT et A dans les réglages, confirmation par Entrée, sauvegarde des trois communications et d'une action personnalisée. App masquée : transmission puis silence au relâchement, audio réellement reçu par les autres clients via LiveKit pour squad, leaders et opération ; mute/unmute sans double déclenchement.
- Ce parcours en source remplace uniquement le périphérique physique par un lecteur simulé, en amont du vrai lecteur Node, du gestionnaire global, de l'IPC et de LiveKit. Le parcours est également répété sur l'exécutable Windows final pour l'interface, l'IPC et l'audio, avec événements simulés à la frontière IPC. Aucun essai avec une manette physique ni preuve de compatibilité de chaque modèle n'est revendiqué.
- Sources et notes comparées à l'ASAR final ; version, exécutable natif et sa source distribuée vérifiés. Contrôles publics et cohérence des 45 notes réussis.

Traces locales : `artifacts/gamepad-unit-results.txt`, `artifacts/gamepad-bzn5GT`, `artifacts/gamepad-VxqmaQ`, `artifacts/release-0290.json`.

## Livraison

Livraison cliente uniquement. L'API 0.28.0 et le bot Discord 0.2.2 n'ont pas besoin de modification. Aucun redémarrage de l'API ou de LiveKit n'est nécessaire.

Installeur : `HEXAGONE-Setup-0.29.0-win64.exe`, 118 739 726 octets. SHA-256 : `2edf77aeb0c77430851471998f41e420211e0cc3ae410197f4aba0511cd6e6fb`.

Publication du 11 décembre 2026 vérifiée : téléchargement, empreinte et 45 notes sur le site ; flux de mise à jour signé et EXE directs sur les domaines actuel et historique. Les redirections du site restent correctes. API et bot inchangés et disponibles ; LiveKit conserve son PID 2053231. Copie privée synchronisée et helper recompilé sans toucher aux données locales.

Références des interfaces Windows : [XInputGetState](https://learn.microsoft.com/en-us/windows/win32/api/xinput/nf-xinput-xinputgetstate), [XINPUT_GAMEPAD](https://learn.microsoft.com/en-us/windows/win32/api/xinput/ns-xinput-xinput_gamepad), [joyGetPosEx](https://learn.microsoft.com/en-us/windows/win32/api/joystickapi/nf-joystickapi-joygetposex) et [JOYINFOEX](https://learn.microsoft.com/en-us/windows/win32/api/joystickapi/ns-joystickapi-joyinfoex).
