# HEXAGONE 0.23.0 — 2 décembre 2026

## Changements

- Affichage en arrière-plan : désactivation des mises en veille Chromium sur Windows avant le lancement des fenêtres, en conservant les autres options existantes. `backgroundThrottling: false` reste actif. Un rappel natif de peinture à 1 Hz s’applique aux fenêtres visibles non focalisées : fenêtre principale pendant le vocal et overlay affiché. Il ne prend pas le focus et s’arrête avec la fenêtre.
- L’overlay ne réapplique plus sa position, ses dimensions ou sa capacité de focus à chaque prise de parole. Ces appels natifs ne sont faits que si leur valeur change.
- Les fenêtres de gestion ne reçoivent plus les mutations de l’interface vocale derrière une liste ouverte. La sélection est conservée ; le reste de la page se synchronise à la fermeture. Le vocal et les mises à jour de l’overlay continuent pendant ce temps.
- Ping vocal affiché en bas à gauche : RTT de la connexion RTC principale, échantillonné toutes les trois secondes. La paire ICE sélectionnée est utilisée, puis le transport de réception si nécessaire. Une valeur indisponible affiche un tiret ; le ping disparaît à la déconnexion. Il ne représente pas la latence complète micro → casque.
- Un briefing réellement vide depuis dix secondes est fermé automatiquement. L’opération, ses inscriptions et les squads restent en place. Les joueurs muets ou silencieux comptent comme présents. Une nouvelle demande de connexion ou de rassemblement redonne un délai ; un échec de lecture des présences annule le décompte. La fermeture est vérifiée dans la file de sauvegarde des comptes pour ne pas effacer un nouveau rassemblement.

## Vérifications

- `npm test` : 171 tests réussis, dont sélection du ping, délai de réponse des mesures, réponses tardives après déconnexion, conservation des options Chromium existantes, cycle de peinture sans focus et fermeture concurrente des briefings.
- `tests/voice-stability-ui.mjs` sur sources puis binaire empaqueté : trois clients Windows et un LiveKit local. Sélections d’affectation et d’adjoint conservées pendant les changements d’activité ; aucune mutation dans le formulaire, bon joueur affecté et grade d’adjoint appliqué. Ping mesuré sur la vraie connexion RTC locale, pas une valeur d’exemple.
- Même test : progression des animations de la page principale et de l’overlay derrière une fenêtre native inactive placée à droite ; activité de l’overlay avec l’app réduite ; absence de nouveaux appels natifs de déplacement et de focus pendant les prises de parole à effectif inchangé.
- Même test : briefing conservé avec ses joueurs muets, puis fermeture après déconnexion du premier et fermeture de l’app du dernier, sans action Quitter le briefing. Inscription de la squad, ses membres et son adjoint conservés ; salon retiré de l’arborescence. Délai raccourci à 1,5 seconde uniquement dans ce test isolé.
- `tests/operation-voice-ui.mjs` : briefing, membres, visites et déplacements admin, canaux d’opération et maintien des autres connexions.
- `tests/navigation-ui.mjs` : lecture, brouillons et défilement conservés, réglages et notifications Windows.
- `tests/members-overlay-ui.mjs` sur binaire empaqueté : placement libre, validation, annulation et redémarrage, colonnes et droits de gestion, positions de lecture.
- Tests visibles sur l’écran droit avec profils isolés ; microphone et lecture simulés. Le gel intermittent signalé dans Wardogs n’a pas été reproduit dans une partie réelle : les tests établissent le fonctionnement en arrière-plan et sous une fenêtre de couverture, pas une validation avec chaque jeu, GPU ou pilote des joueurs.
- 129 fichiers source et assets identiques au contenu de l’archive empaquetée ; installeur, composant audio natif, manifeste Ed25519 et compatibilité avec le vérificateur de la version 0.17 validés. Aucune signature Authenticode reconnue n’est revendiquée.
- Site contrôlé sur ordinateur et mobile sans fenêtre visible. 38 patchnotes, contrôle des sources publiques et des différences réussis.

Références : [options de fenêtre Electron](https://www.electronjs.org/docs/latest/api/browser-window/), [repeinture avec invalidate](https://www.electronjs.org/docs/latest/api/web-contents/#contentsinvalidate), [suivi des fenêtres masquées dans Chromium](https://github.com/chromium/chromium/blob/main/docs/windows_native_window_occlusion_tracking.md).

## Publication

- Client et API 0.23.0. Installeur `HEXAGONE-Setup-0.23.0-win64.exe`, 118600199 octets.
- SHA-256 : `5c3ee6fb8b5d3597b6791cf833e0a5193e0b109beb604089f892586af5910c6d`.
- Avant activation de l’API, essai du candidat sur une copie temporaire des données : ouverture sans migration et santé 0.23.0, sans écriture sur la base de production.
- Sauvegarde des données et de la configuration avant redémarrage de l’API. Après activation, configuration et 39 comptes identiques ; 5 squads et 1 opération conservées. Seuls les marqueurs de briefing peuvent être nettoyés automatiquement.
- API : `/opt/umbra/current` vers `/opt/umbra/releases/0.23.0`. LiveKit actif avec le même PID 2053231 ; aucun redémarrage de LiveKit ni du service Lotus.
- Flux de mise à jour : `/opt/umbra/updates/releases/0.23.0`. Manifeste signé et début de l’EXE servis directement sur les deux domaines ; téléchargement, empreinte, redirections et 38 notes vérifiés en HTTPS.
- Sauvegardes : `/var/backups/umbra/pre-0.23.0-20261202-server` et `/var/backups/umbra/pre-0.23.0-20261202`.
