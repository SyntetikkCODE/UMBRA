# Préparation Microsoft Store — 5 décembre 2026

## Résultat

Paquet local : `store-dist/preview/HEXAGONE-Store-PREVIEW-0.23.1-x64.msix`.

174 322 192 octets ; SHA-256 `00ce270bfaab36decb556ca1c25d56044460516fa5260acdc94c2d75ef632833`.

Il utilise l’identité fictive `HEXAGONE.PackagingPreview` et n’a pas de signature ni de Store ID. Ce fichier ne doit être ni soumis tel quel, ni proposé aux joueurs. Aucune inscription, réservation, soumission ou publication Store n’a été effectuée.

## Vérifications réalisées

- 183 tests unitaires réussis. Les cinq nouveaux tests couvrent l’identité Partner Center obligatoire, le refus des données d’exemple, les marqueurs de distribution, les liens Store validés et l’absence totale de recours à NSIS dans le mode Store.
- Fabrication réelle par la cible AppX et MakeAppx du SDK 10.0.26100.0, outils electron-builder `winCodeSign 1.1.0` avec sommes de contrôle intégrées. Aucune signature, génération ou installation de certificat n’est nécessaire à cette fabrication.
- Archive MSIX relue : identité/version 0.23.1.0 x64, exécutable `app/HEXAGONE.exe`, application `Windows.FullTrustApplication`, capacités `internetClient`, `runFullTrust`, `microphone`, `webcam`, composant `HEX.AudioCapture.exe`, six images du logo HEXAGONE et marqueur de préparation explicite.
- Sortie limitée au MSIX : la cible est explicitement sélectionnée dans l’API de fabrication, pour éviter de concaténer la cible NSIS héritée de la configuration de base. Le premier essai avait aussi produit des EXE de test ; ils ont été retirés du dossier de prévisualisation.
- SDK moderne utilisé pour éviter l’extraction des liens symboliques macOS de l’ancien paquet d’outils. Aucune permission Windows, politique de sécurité ou élévation n’a été modifiée.
- `STORE UI PASS` sur l’exécutable de préparation : profil isolé, écran droit, statut de préparation non publiée, pas de bouton d’installation EXE, pas de mise à jour au démarrage ni de lancement Store vers une fiche inexistante.
- `VOICE STABILITY PASS` à trois clients locaux à partir du dossier préparé : vocal, présence, ping, overlay, gestion de squad et briefing conservés. Cette vérification réutilise les vrais échanges RTC locaux, pas le serveur de production.
- `check:public`, `check:notes` et `git diff --check`.

## Ce qui reste à vérifier

Le lancement du dossier décompressé n’est pas une installation MSIX. La virtualisation des fichiers/profils, l’identité de barre des tâches, les permissions effectives, les captures natives et les mises à jour devront être validées sur une installation réelle avec les valeurs Partner Center, puis via le Store. Le Windows App Certification Kit et la certification Microsoft n’ont pas été exécutés.

Le compte individuel gratuit n’est pas encore créé. Il manque la réservation du nom et les quatre valeurs du fichier `store/identity.example.json`. La fabrication destinée à une soumission refuse de fonctionner sans elles.

Le site, le flux de mise à jour EXE, l’API et LiveKit n’ont pas été déployés ou redémarrés pour cette préparation. Les joueurs continuent d’utiliser la version 0.23.1 déjà distribuée. Aucune note de mise à jour n’annonce cette préparation comme disponible.
