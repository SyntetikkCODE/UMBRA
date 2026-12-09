# HEXAGONE 0.25.0 — catégories et icônes

## Changements

La page Escouades sépare les squads non inscrites à une opération en deux catégories repliables : fixes et temporaires. Les opérations restent au-dessus et contiennent leurs squads des deux types. La liste latérale applique le même regroupement aux vocaux et aux salons textuels liés à chaque squad. L'accueil vocal et les discussions de la team restent communs.

L'ouverture des catégories est mémorisée séparément pour la page et la liste latérale, par compte et serveur. Les notifications textuelles sont reportées sur l'en-tête d'une catégorie, y compris lorsqu'elle est repliée. Le rangement personnel des salons reste disponible à l'intérieur de chaque catégorie ; il ne modifie ni les droits ni le rattachement d'une squad à une opération.

Lors de la création d'une opération, un admin peut sélectionner plusieurs squads fixes et temporaires. Un chef peut sélectionner uniquement la sienne. L'inscription est atomique : une squad choisie quitte son ancienne opération et son éventuelle préparation au briefing. Le formulaire indique l'opération d'origine avant de la déplacer. Les anciens clients qui omettent ce choix conservent leur comportement de création.

Un insigne à deux chevrons identifie l'adjoint à droite de son pseudo, notamment dans les cartes, la composition et la liste des joueurs en vocal. Ce repère ne modifie aucun droit permanent.

Le choix d'icônes contient désormais Infanterie, Recon, FOB (château avec drapeau), Tank / Driver et Pilote. Les pictogrammes Recon et Infanterie sont conservés. Les identifiants des anciennes icônes restent compatibles avec les squads et modèles existants ; Radio est affiché comme FOB et les choix Radio/Défense ne sont plus proposés. Les nouveaux SVG sont originaux, inclus dans le dépôt et le paquet, sans dépendance distante.

## Validation

- 198 tests automatisés réussis. Les nouveaux cas vérifient le classement, sa priorité par opération, les préférences persistantes et isolées, l'inscription mixte et ses permissions, le retrait de l'ancien briefing, ainsi que la compatibilité des anciennes icônes.
- Deux clients Electron et un serveur LiveKit local, avec données isolées et fenêtres sur l'écran de droite : classement des cartes, vocaux et textuels ; catégories repliées après navigation, mise à jour et reconnexion ; inscription mixte à la création ; déplacement admin vers une opération puis retour dans la bonne catégorie ; rangement des textuels limité à leur catégorie ; icônes du formulaire ; repère de l'adjoint sur carte, composition et présence vocale réelle.
- Le même scénario passe avec l'exécutable Windows final. Capture visuelle de l'interface inspectée.
- Régressions réussies de la gestion des comptes, du chat et des briefings avec trois clients, dont conservation des connexions existantes lorsqu'une squad arrive au briefing.
- Régression de l'interface compacte : détails d'opération conservés, éléments du DOM stables pendant les changements distants, menus, ordre personnel des textuels et épinglage après relancement, préférence de réduction des animations.
- Les 157 fichiers applicatifs du paquet final correspondent aux sources. Contrôles de publication du dépôt et des 41 entrées de patchnotes réussis.

Le banc historique `tests/ui.mjs` a aussi été lancé : il s'arrête sur le sélecteur `.operation-bottom`, déjà absent de la version précédente. Ce banc conserve notamment des attentes sur l'ancienne couleur jaune et ne constitue pas une validation complète de la version actuelle. Les scénarios récents ci-dessus couvrent les parcours concernés par cette livraison ; ce résultat historique n'est pas compté comme un succès.

## Distribution

`HEXAGONE-Setup-0.25.0-win64.exe` : 118 733 456 octets. SHA-256 : `60117c16930bb960fea0525d9b132de0963aa44475ac69299094dbe04104b479`.

La signature Ed25519 des mises à jour est conservée. Cette livraison n'ajoute pas de certificat Authenticode et ne réalise pas de soumission au Store.

## Publication vérifiée le 9 décembre 2026

- Site et flux de mise à jour activés en 0.25.0. Les deux domaines servent directement le manifeste signé et l'EXE ; le manifeste correspond au fichier construit, et le téléchargement partiel confirme la taille de l'installeur. Les redirections des anciennes pages et les 41 patchnotes sont vérifiées.
- API 0.25.0 vérifiée sur les URL publique actuelle et historique. Redémarrage de l'API uniquement, sans joueur en vocal au contrôle préalable : PID API 3319260, PID LiveKit 2053231 inchangé.
- Sauvegarde privée préalable : `/var/backups/hexagone/server-0.25.0-20261209`. Fichier des comptes identique octet pour octet après redémarrage : les 47 comptes et 6 squads existantes sont conservés. Réouverture confirmant également les 21 messages ; aucune opération n'existait au moment de ce déploiement.
- Sources publiées dans `3cc31c3`. Copie privée synchronisée avec sauvegarde des anciennes sources, configuration et données conservées.
