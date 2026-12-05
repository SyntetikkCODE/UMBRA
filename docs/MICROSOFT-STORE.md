# Publier HEXAGONE sur le Microsoft Store

## État de la préparation

La fabrication d’un paquet MSIX x64 est préparée, avec le logo HEXAGONE et un mode de mise à jour géré par le Store. Le site et l’API actuels continuent de fonctionner. Rien n’est soumis ni publié sur le Store à cette étape.

La commande de prévisualisation utilise une identité fictive explicite. Elle vérifie la fabrication du paquet ; elle ne prouve ni son acceptation par Microsoft ni le fonctionnement sous une véritable identité Windows installée.

## 1. Créer le compte gratuit

1. Partir de [storedeveloper.microsoft.com](https://storedeveloper.microsoft.com/).
2. Choisir **Get started for free**, puis **Individual developer — Free**.
3. Utiliser un compte Microsoft personnel et effectuer soi-même la vérification d’identité demandée (pièce d’identité et selfie).
4. Terminer l’inscription, puis ouvrir Partner Center avec le même compte Microsoft.

Si un parcours demande les anciens frais d’inscription de 19 $, revenir au point d’entrée ci-dessus. Ne pas transmettre de mot de passe, document d’identité ou selfie dans le projet ou dans le chat. Les conditions du programme sont à lire et accepter par le titulaire.

## 2. Réserver le nom et copier l’identité

Dans **Apps and games**, créer une nouvelle application et tenter de réserver **HEXAGONE**. La disponibilité du nom reste à vérifier dans le compte.

Dans la fiche : **Product management → Product identity**. Copier exactement :

| Valeur Microsoft | Champ du fichier local |
| --- | --- |
| Package/Identity/Name | `identityName` |
| Package/Identity/Publisher | `publisher` |
| Package/Properties/PublisherDisplayName | `publisherDisplayName` |
| Store ID | `productId` |

Ces quatre identifiants sont publics ; aucun secret Microsoft ou certificat n’est nécessaire pour les utiliser. Copier `store/identity.example.json` vers `store/identity.local.json` et remplacer les quatre valeurs. Le fichier local est exclu de Git.

## 3. Construire

```powershell
# Vérification locale sans compte : identité fictive, aucun envoi.
npm run dist:store:preview

# Paquet avec les valeurs exactes de Partner Center.
npm run dist:store
```

Les sorties sont séparées : `store-dist/preview/` et `store-dist/submission/`. Seul le paquet de `submission` est candidat à la soumission. Le build ne publie rien, ne signe pas le manifeste EXE existant, n’achète pas de certificat et n’installe aucun certificat sur Windows.

Le paquet `.msix` est fabriqué par la cible AppX d’electron-builder et les outils Microsoft MakeAppx du SDK Windows. Ces formats sont acceptés par le Store. L’application reste une application de bureau `Windows.FullTrustApplication`, avec `runFullTrust`, accès réseau, micro et caméra. La clé de signature de mise à jour EXE n’intervient pas.

## 4. Recette avant soumission

- Installer et tester une vraie version avec identité Windows dans un environnement de validation, puis via une distribution de test Store lorsque le compte le permet. Le lancement du dossier décompressé seul ne valide pas MSIX.
- Vérifier micro/sortie, caméra, partage d’une fenêtre avec son, raccourcis clavier/souris, overlay et son placement, lecteur réduit et notifications.
- Tester la reprise du profil existant et de la session sur un PC ayant l’installeur EXE. La virtualisation des fichiers de MSIX et la coexistence des deux distributions restent à vérifier en installation réelle.
- Vérifier que la version Store ouvre le Store pour les mises à jour et ne télécharge jamais l’installeur NSIS. Le mode Store ne remplace ni ne désinstalle automatiquement la version EXE.
- Fournir à l’équipe de certification un accès de test fonctionnel, distinct des comptes de joueurs, avec les instructions de connexion. Ne pas publier ces identifiants dans GitHub.
- Relire la notice de confidentialité, les contacts de support, les droits sur les ressources et remplir le questionnaire d’âge selon le fonctionnement réel des communications entre utilisateurs.

Le logo n’est pas une certification Windows. Le programme SignPath précédent n’intervient pas dans cette procédure. Le Store re-signe le paquet après certification ; cela ne signe pas rétroactivement l’installeur EXE du site.

## 5. Fiche et publication

Le brouillon français est dans `store/LISTING.fr.md`. Ajouter des captures propres de l’application et les informations de confidentialité/support validées par le titulaire. Pour `runFullTrust`, expliquer le besoin des fonctions de bureau : overlay, raccourcis globaux et capture de la fenêtre sélectionnée avec son.

Soumettre le paquet final dans la section **Packages (MSIX/AppX)**. Ne pas choisir le formulaire **EXE/MSI**, qui demanderait une signature Authenticode à notre charge. Attendre la certification et traiter les retours Microsoft avant de publier.

Après disponibilité réelle de la fiche, le bouton du site pourra pointer vers `https://apps.microsoft.com/detail/STORE_ID`. Les clients EXE existants garderont leur accès pendant la transition ; aucun remplacement silencieux d’un installeur publié sous le même numéro.

## Références officielles

- [Inscription individuelle gratuite](https://learn.microsoft.com/en-us/windows/apps/publish/whats-new-individual-developer)
- [Identité du produit](https://learn.microsoft.com/en-us/windows/apps/publish/view-app-identity-details)
- [Soumission et signature MSIX/AppX](https://learn.microsoft.com/en-us/windows/apps/publish/get-started)
- [Distribution d’une application de bureau](https://learn.microsoft.com/en-us/windows/apps/distribute-through-store/how-to-distribute-your-win32-app-through-microsoft-store)
- [Transition EXE vers Store](https://learn.microsoft.com/en-us/windows/apps/distribute-through-store/how-to-transition-users-from-your-web-unpackaged-app-to-store-packaged-app)
- [Détection du contexte MSIX par Electron](https://www.electronjs.org/docs/latest/api/process#processwindowsstore-readonly)
