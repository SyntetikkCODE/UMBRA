# HEXAGONE 0.28.0 — squads fixes et textuels

## Comportement

Le chef actuel d'une squad fixe peut modifier ses postes, sa taille, ses affectations et son adjoint, ainsi que transférer le commandement et changer son propre poste. Le droit est contrôlé par le modèle partagé et l'API, à partir de l'identité authentifiée. Un adjoint, un simple membre ou le créateur historique d'une fixe n'obtient pas ce droit. Un transfert retire immédiatement les droits à l'ancien chef.

La création, la suppression et la conversion d'une squad fixe restent réservées aux admins. Les membres ordinaires restent affectés par le chef ou les admins. Le formulaire du chef conserve le type fixe même si son sélecteur est désactivé ; les joueurs déjà affectés sont conservés lors d'un changement de composition.

Les salons textuels automatiques `squad:…` ne sont plus générés par l'API et sont filtrés dans le client, y compris si un ancien serveur en renvoie. Les anciennes lectures, publications et pièces jointes de ces salons sont refusées. Leurs données restent conservées sur disque. Général, annonces et salons personnalisés conservent leurs accès. Rejoindre une squad ne bascule plus automatiquement sur sa discussion textuelle.

## Vérification

- 245 tests automatisés réussis. Nouveaux contrôles : gestion d'une fixe par son chef, transfert des droits, refus pour les autres membres, conversion et suppression protégées ; retrait des textuels automatiques sans effacement de leur historique. Les tests de chats privés utilisent des salons personnalisés pour conserver la couverture de leurs permissions.
- Parcours à trois clients Electron sur profils isolés et écran de droite, puis répété sur l'exécutable Windows final : modification de rôle et ajout d'une place, nomination d'adjoint, changement du poste du chef, synchronisation des autres clients, absence de gestion pour l'adjoint, droits retirés après transfert. Discussion générale et effacement du texte après envoi vérifiés.
- Régression à deux clients avec LiveKit local, en source puis sur l'exécutable final : double affectation fixe/temporaire, choix du vocal, radio de l'opération, briefing et changement de briefing. Une seule salle principale par joueur ; SID des autres participants conservé. Aucun textuel automatique affiché.
- Sources modifiées et notes comparées à l'archive applicative ; version 0.28.0 vérifiée. Contrôles publics et des 44 patchnotes réussis.

## Publication du 10 décembre 2026

API activée sans joueur en vocal. Sauvegarde privée préalable dans `/var/backups/hexagone/server-0.28.0-20261210`. Les 47 comptes et 7 squads présents au déploiement sont conservés. Comparaison finale : identifiants de connexion et squads identiques, fichier des discussions inchangé, trois anciens messages de squad conservés et plus aucun textuel automatique renvoyé pour les joueurs. Le bot Discord reste prêt ; LiveKit conserve son PID 2053231.

Site et mise à jour automatique publiés. Vérification des deux flux de téléchargement, de la signature du manifeste, de l'EXE direct, du lien et de l'empreinte affichés, des redirections et des 44 notes de version.

Installeur : `HEXAGONE-Setup-0.28.0-win64.exe`, 118 734 659 octets. SHA-256 : `ebc725ae426d583ac466f6d3d6c736717d59b6570ca3004fd49aae90eff75522`.

La mise à jour du client est nécessaire pour afficher les commandes de gestion du chef d'une squad fixe. Le bot Discord ne nécessite aucune modification pour cette livraison.
