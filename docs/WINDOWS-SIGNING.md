# Signature Windows — état au 3 décembre 2026

## Préparation HEXAGONE 0.23.1 — 5 décembre 2026

Le composant audio est renommé `HEX.AudioCapture.exe`, avec le nom de produit HEXAGONE et la version du client dans ses métadonnées Windows. Ce renommage ne lui donne pas de signature Authenticode : aucun certificat reconnu n’a été obtenu.

SourceForge propose l’hébergement et l’analyse antivirus, sans offre de signature identifiée pour ce projet. OSSign propose une signature gratuite pour certains projets open source, mais suspend actuellement les nouvelles candidatures. Un certificat créé localement ne devient pas automatiquement reconnu avec le temps.

Le Microsoft Store reste une voie gratuite via un paquet **MSIX**, après validation. Le site et les serveurs restent utilisables ; le bouton de téléchargement pourra ouvrir la fiche Store ou utiliser son Web Installer. Le Store signe le paquet accepté ; cela ne signe pas rétroactivement l’installeur NSIS distribué aujourd’hui. La version Store utilisera les mises à jour du Store. Aucun compte Store, aucune soumission et aucun changement de canal de distribution n’ont été réalisés.

Références : [SourceForge](https://sourceforge.net/create/), [OSSign](https://ossign.org/), [signature Microsoft](https://learn.microsoft.com/en-us/windows/apps/package-and-deploy/code-signing-options), [liens et Web Installer](https://learn.microsoft.com/en-us/windows/apps/distribute-through-store/how-to-use-store-web-installer-for-distribution).

## Constat sur HEXAGONE 0.23.0

L’installeur, `HEXAGONE.exe` et le composant original `UMBRA.AudioCapture.exe` ne sont pas signés Authenticode. Plusieurs bibliothèques et modules natifs livrés avec l’app sont également non signés. La signature Ed25519 des mises à jour ne remplace pas une signature reconnue par Windows.

La candidature SignPath Foundation a été refusée faute de visibilité publique. Le workflow préparé ne dispose donc d’aucun certificat actif. Son validateur vérifiait encore le nom de produit UMBRA ; il attend désormais HEXAGONE par défaut, avec un paramètre explicite pour un autre produit. Le composant audio ajouté depuis cette préparation n’est pas couvert par l’ancienne liste de fichiers SignPath.

Sur le PC de développement, les journaux accessibles des sept derniers jours ne montrent pas d’événement HEXAGONE/UMBRA correspondant. Cela ne permet pas de conclure sur les PC des joueurs. Le nom de la détection et le fichier concerné dans l’Historique de protection restent nécessaires pour analyser les suppressions signalées.

## Bien identifier le blocage

- **Smart App Control** contrôle l’exécution des applications inconnues ou non fiables. Une signature d’un fournisseur reconnu est une voie normale de prise en charge ; un certificat créé soi-même n’apporte pas la confiance publique recherchée.
- **SmartScreen** utilise notamment la réputation. Une signature reconnue identifie l’éditeur, mais ne garantit pas la disparition immédiate de toutes les alertes sur un nouveau téléchargement.
- **Defender ou un antivirus tiers** peut mettre un fichier en quarantaine. Une signature ne dispense pas de faire analyser une détection incorrecte.

Ne pas intégrer de désactivation, d’exclusion antivirus ou de modification du magasin de certificats des joueurs à l’installeur. Ne pas demander une désactivation générale comme procédure habituelle d’installation.

## Deux voies concrètes

### Garder l’installeur et les mises à jour actuelles : Certum Open Source

La boutique officielle affiche **49 € pour l’offre cloud SimplySign**. La gamme Open Source est annoncée pour une validité d’un an. Confirmer le montant final pour la France et les conditions du produit avant paiement ; aucun achat n’a été effectué.

Cette offre est destinée aux personnes physiques publiant un projet open source non commercial. Certum demande une vérification d’identité, un justificatif d’adresse et une adresse publique permettant de relier le demandeur au projet. La clé reste dans le service SimplySign, sans carte physique à acheter pour cette offre cloud. Le certificat affiche une identité de développeur open source ; ce n’est pas simplement un certificat anonyme au nom HEXAGONE.

À préparer après validation de l’éligibilité :

1. Confirmer la couverture de l’offre, le prix final et les conditions des ressources distribuées avec le projet.
2. Créer le compte Certum et effectuer la vérification d’identité directement auprès du fournisseur.
3. Configurer SimplySign et la signature pendant le build, avant l’intégration des composants à l’installeur.
4. Couvrir les exécutables et bibliothèques nécessaires, pas seulement l’installeur : app, désinstalleur, composant audio et modules natifs. Conserver les signatures valides des fournisseurs ; traiter les fichiers tiers non signés selon leurs licences et les règles du service choisi.
5. Vérifier les signatures et les horodatages, puis recalculer le blockmap et les empreintes de mise à jour. Publier sous un nouveau numéro, sans remplacer un installeur existant.
6. Faire une recette sur un Windows avec Smart App Control activé : installation, démarrage, raccourcis globaux, vocal, partage avec son, overlay, mise à jour et désinstallation.

L’offre ne garantit ni l’acceptation du dossier ni l’absence de faux positifs antivirus. Les documents d’identité et les secrets de signature ne doivent pas être placés dans le dépôt.

Sources : [offre cloud à 49 €](https://shop.certum.eu/open-source-code-signing-on-simplysign.html?___store=certum_en), [gamme et durée](https://www.certum.eu/en/code-signing-certificates/), [documents et restrictions](https://support.certum.eu/en/code-signing-required-documents/).

### Éviter l’achat d’un certificat : Microsoft Store en MSIX

L’inscription d’un développeur individuel est annoncée gratuite. Pour une soumission **MSIX**, Microsoft signe le paquet après certification et prend en charge sa distribution. Cette offre n’équivaut pas à obtenir un certificat pour signer l’installeur EXE du site.

Il faut préparer un canal Store distinct et vérifier ses contraintes : identité du paquet, conservation des préférences existantes, mises à jour gérées par le Store, lancement du composant audio, raccourcis globaux et overlay. La présence d’un compte et de salons privés implique aussi de préparer l’accès nécessaire à la certification. Aucun paquet n’est actuellement soumis ou approuvé.

Une soumission Store du **EXE/MSI actuel** exige déjà une signature reconnue du binaire et de ses fichiers PE : elle ne résout pas gratuitement le problème actuel.

Sources : [inscription individuelle gratuite](https://blogs.windows.com/windowsdeveloper/2025/09/10/free-developer-registration-for-individual-developers-on-microsoft-store/), [signature des paquets et choix de distribution](https://learn.microsoft.com/en-us/windows/apps/package-and-deploy/code-signing-options), [exigences EXE/MSI](https://learn.microsoft.com/en-us/windows/apps/publish/publish-your-app/msi/app-package-requirements).

## Autres pistes

Azure Artifact Signing propose une offre Basic à 9,99 USD par mois, mais la validation publique des **particuliers reste réservée aux États-Unis et au Canada**. Elle ne convient donc pas au dossier actuel d’un particulier en France. Ne pas sélectionner artificiellement un autre pays ou une autre forme juridique.

SignPath Foundation reste une possibilité de nouvelle candidature si la visibilité du projet progresse. Aucun accord n’a été obtenu et ce n’est pas une solution immédiate confirmée.

Sources : [éligibilité Azure](https://learn.microsoft.com/en-us/azure/artifact-signing/quickstart), [tarifs](https://learn.microsoft.com/en-us/azure/artifact-signing/how-to-change-sku), [conditions SignPath](https://signpath.org/terms).

## Préparer une analyse Microsoft

Pour une suppression ou quarantaine, récupérer le nom exact de la menace, le produit de sécurité, la version de Windows, la version d’HEXAGONE et le fichier concerné. Soumettre le binaire exact à [Microsoft Security Intelligence](https://www.microsoft.com/en-us/wdsi/filesubmission), en choisissant Defender, SmartScreen ou Smart App Control selon le cas.

Le dossier peut mentionner les composants légitimes : raccourcis clavier/souris globaux avec uiohook, capture du son d’une application choisie pour le partage, connexion au serveur de la team et mises à jour. Ne pas prétendre qu’un faux positif est confirmé avant le résultat de l’analyse. Aucun fichier ni message n’a été envoyé à Microsoft pendant ce diagnostic.

Référence : [fonctionnement de Smart App Control](https://support.microsoft.com/en-us/windows/security/threat-malware-protection/smart-app-control-frequently-asked-questions).

## Inventaire reproductible

```powershell
./build/audit-windows-signatures.ps1 -Root ./dist/win-unpacked -Installer ./dist/HEXAGONE-Setup-0.23.0-win64.exe
```

Le script lit les signatures et les empreintes, sans modifier les binaires. Il ignore les modules natifs Linux/macOS éventuellement présents parmi les dépendances. `-RequireTrusted` transforme les signatures absentes ou invalides en échec, pour une future étape de validation d’une distribution signée.

Ces préparatifs n’ajoutent aucun certificat, ne modifient pas les protections Windows et ne changent pas la version distribuée.
