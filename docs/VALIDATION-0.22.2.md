# HEXAGONE 0.22.2 — 1er décembre 2026

Maintenance des textes de l’historique à la demande de l’utilisateur. Cette intervention n’a pas d’entrée dans les patchnotes.

## Contenu

- Les 37 versions existantes sont réécrites en français plus court : un point par changement, sans multiplier les explications d’une même fonction.
- Titres et listes passent de 4008 à 1858 mots, soit environ 54 % de texte en moins ; 98 points au lieu de 165. Numéros, dates, ordre et marqueurs d’archives inchangés.
- `AGENTS.md` fixe cette façon de rédiger les prochains patchs. La source commune reste `src/release-notes.mjs`, utilisée par l’app, le site et `CHANGELOG.md`.
- Le client 0.22.2 distribue le nouvel historique. `patchnotesVersion: "0.22.1"` autorise explicitement une version de maintenance sans nouvelle annonce ; une version normale conserve le contrôle exigeant ses propres notes. Ce champ doit être retiré à la prochaine mise à jour annoncée.
- La dernière note reste 0.22.1. Un joueur qui l’a déjà lue n’a pas de nouvelle fenêtre d’annonce pour cette maintenance.

## Vérifications

- `npm test` : 166 tests réussis. Vérifications des notes générées, des sources publiques et des différences réussies.
- Comparaison avec la source précédente : les 37 listes ont changé, sans ajout ni perte de version ou de date ; aucune entrée 0.22.2.
- `tests/release-notes-ui.mjs` sur sources puis sur binaire empaqueté : 37 entrées, version installée correcte, archives regroupées, ouverture au clavier, lecture hors ligne, affichage compact et données du compte inchangées.
- `tests/startup-notices-ui.mjs` sur sources puis sur binaire empaqueté : patchs manqués, nouvelle installation, compte mémorisé et redémarrage, fenêtre compacte ; absence d’annonce lorsque 0.22.1 est déjà lue. Fenêtres visibles sur l’écran droit, avec profils isolés.
- Contrôle visuel de l’historique dans les réglages. Site vérifié sans fenêtre visible sur ordinateur et mobile.
- 127 fichiers source et assets identiques à l’archive empaquetée. Installeur, sources du composant natif, empreintes et manifeste Ed25519 vérifiés ; le vérificateur de la version 0.17 accepte la mise à jour.

## Publication

- Installeur : `HEXAGONE-Setup-0.22.2-win64.exe`, 118599056 octets.
- SHA-256 : `0c736770f27b7648f43305e88607462f487f714b60460033d1227b7afe198a9c`.
- Flux de mises à jour : `/opt/umbra/updates/releases/0.22.2`.
- Site et 37 notes vérifiés en HTTPS, sans entrée 0.22.2. Les deux domaines servent directement le manifeste signé et le début du fichier EXE ; les anciennes pages redirigent vers le site HEXAGONE.
- API maintenue en 0.20.0, PID 3170914 identique avant et après publication ; LiveKit actif. Aucun redémarrage ni modification des données serveur.
- Sauvegarde du site : `/var/backups/umbra/pre-0.22.2-20261201`.
