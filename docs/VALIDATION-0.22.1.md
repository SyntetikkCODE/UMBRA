# HEXAGONE 0.22.1 — 30 novembre 2026

Les comptes sans photo de profil utilisent une icône Lucide sur fond coloré. Une palette de dix couleurs est partagée entre les profils, les vocaux, les membres, le chat et l’overlay. La couleur est calculée à partir de l’identifiant aléatoire du compte ; elle ne dépend ni du pseudo, ni du poste, ni de l’appareil et ne change pas à chaque affichage. Plusieurs comptes peuvent avoir la même couleur. Les photos choisies gardent la priorité et leur retrait restaure la couleur du compte.

## Vérifications

- `npm test` : 166 tests réussis. Contrôles des sources publiques, des notes générées et des différences réussis.
- QA de présentation locale puis sur le binaire empaqueté : dix couleurs distinctes dans la palette, icônes visibles, cohérence entre compte et colonne des membres, conservation après changement de pseudo et redémarrage, remplacement par une photo puis retour à la couleur après retrait ; avatars du chat cohérents avec ceux du compte.
- Le parcours de QA réutilise les trois clients isolés de la vérification membres/overlay : présence et hors ligne, restrictions admin, groupes repliés, lecture et brouillon du chat, placement libre de l’overlay, validation et annulation. Les fenêtres visibles restent sur l’écran droit via `UMBRA_TEST_DISPLAY=right` ; aucun compte de test en production.
- `tests/overlay-ui.mjs` sur le binaire empaqueté : photo personnalisée et avatar par défaut dans la même fenêtre transparente, voix et silence, sourdine, coins et maintien au-dessus de la fenêtre principale réduite. Vérifications existantes du retour micro et de l’amplification conservées. Contrôle visuel des captures de la palette, des membres et de l’overlay effectué.
- 127 fichiers source et assets identiques au contenu de l’archive empaquetée. Exécutable natif et sources de licence concordants. Taille, empreinte et manifeste Ed25519 validés ; le vérificateur de la version 0.17 accepte la mise à jour. Aucune signature Authenticode reconnue n’est revendiquée.
- Page de téléchargement contrôlée sur ordinateur et mobile sans fenêtre visible ; 37 patchnotes générés. Publication HTTPS vérifiée, manifeste et début d’EXE servis directement sur les deux domaines, redirections des anciennes pages et lien de téléchargement corrects.

## Publication

- Téléchargement : https://hexagone.lotus-order.fr/
- Installeur : `HEXAGONE-Setup-0.22.1-win64.exe`, 118603269 octets.
- SHA-256 : `49ad85b49d44b32bc27bbb64c9ebdc4a6f8b6abce59ef083f7547804191c824a`.
- Flux courant : `/opt/umbra/updates/releases/0.22.1`.
- API conservée en 0.20.0, PID 3029732 identique avant et après ; LiveKit actif. Aucun redémarrage ni changement des comptes ou de la base serveur.
- Sauvegarde du site avant publication : `/var/backups/umbra/pre-0.22.1-20261130`.
