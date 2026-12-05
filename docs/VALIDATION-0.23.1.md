# HEXAGONE 0.23.1 — 5 décembre 2026

## Changements

- Composant Windows `HEX.AudioCapture.exe`, source distribuée `HEX-AudioCapture.cs`, licence propre `HEX-MIT.txt`, exports HEX et ancienne icône retirée.
- Identifiant Windows et origine interne HEX. GUID NSIS explicitement conservé pour que l’installeur mette à jour l’installation existante.
- Profil `%APPDATA%/HEXAGONE` : copie de l’ancien profil sans suppression de l’original, comptes `hex-accounts.json`, reprise de l’origine navigateur et des préférences. Une donnée actuelle invalide n’est jamais remplacée silencieusement par une ancienne copie.
- Adresse API `https://hexagone.lotus-order.fr/api`, mises à jour `/updates/`. Sessions et préférences liées aux anciens chemins sont reprises. Les anciens endpoints restent directs pour les clients déjà distribués.
- Les anciens noms restent uniquement dans les migrations, les garde-fous sur le véritable dépôt GitHub et les archives de validation. Ne pas supprimer ces références par remplacement global.

## Vérification

- `npm test` : 178 tests réussis, dont 7 sur la migration et l’identité d’installation.
- `npm run check:notes`, `npm run check:public`, `git diff --check`.
- Migration réelle d’un profil 0.17 vers le client source et le client Windows construit : même compte, session mémorisée, escouade, raccourcis, réglages et stockage navigateur. Fenêtres sur l’écran droit.
- Essai vocal à trois clients locaux avec LiveKit : connexion, gestion d’escouade, overlay, ping et fermeture du briefing conservés.
- Composant audio Windows construit : démarrage réel contre une fenêtre isolée, validation de l’en-tête HEXAGPCM, format 48 kHz stéréo. Métadonnées Windows HEXAGONE / HEX Audio Capture / 0.23.1.0.
- `node verify-release.cjs` : 146 sources/ressources conformes à l’archive construite. Aucun nom de fichier contenant l’ancienne marque dans l’installeur décompressé ni dans `app.asar`.
- Caméra, plein écran, lecteur réduit, raccourcis personnalisés et partage natif entre deux clients : contrôle sur écran droit, fenêtres et signaux de test isolés.
- Recette média complète sur le client construit : `MEDIA ACCEPTANCE PASS`, environ 30 images/s en local, son stéréo isolé du second programme, quatre qualités vidéo, partages simultanés et arrêt des captures au changement de salon. Les essais initiaux ont corrigé deux attentes du banc de test : attendre le rendu après ajout d’un raccourci et utiliser le nouveau nom de sa fenêtre de capture.

## Distribution et signature

Installeur : `HEXAGONE-Setup-0.23.1-win64.exe`, 118 598 546 octets.

SHA-256 : `2a1f42e8e16f85abc3ff1a27f7c01f5df495afe129a3ad11b0587b3964cfb12a`.

La signature Ed25519 du manifeste de mise à jour est conservée. L’installeur et le composant audio ne sont **pas signés Authenticode**. Aucun certificat auto-signé n’a été installé et aucune protection Windows n’a été modifiée. Aucune soumission Store n’a été effectuée.

Les nouvelles routes Nginx utilisent les services existants. L’API et LiveKit ne nécessitent aucun redémarrage pour cette livraison cliente.

## Publication vérifiée

- Site et flux de mise à jour activés en 0.23.1 le 5 décembre 2026 ; 39 entrées de patchnotes.
- Manifeste signé et installeur accessibles sans redirection sur `/updates/` et les anciens chemins `/umbra-updates/`, y compris l’ancien domaine.
- API restée en 0.23.0, PID 3218364 inchangé. LiveKit PID 2053231 inchangé. Aucun redémarrage de ces services.
- Sources publiées dans le commit `ecc1051`, copie privée synchronisée avec sauvegarde des sources précédentes ; configuration et données privées préservées.
