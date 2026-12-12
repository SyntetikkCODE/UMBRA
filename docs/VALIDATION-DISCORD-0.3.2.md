# Bot Discord 0.3.2 — arrivée en retard

Le message quotidien propose « En retard ». Le formulaire reprend le type de squad et le rôle déjà enregistrés, signale une arrivée après 21 h et permet une heure estimée facultative (Paris). « Participer / Modifier » reprend ce statut ; choisir « Présent à 21 h » le retire. L'édition ne crée pas de deuxième inscription et ne retire pas une affectation existante.

Le marqueur RETARD apparaît dans l'attente, dans le menu des candidats des Squad Leads, dans leur liste de membres et dans la squad affichée publiquement. Une heure fournie apparaît à côté du marqueur. Les grands groupes sont découpés en plusieurs champs pour conserver tous les joueurs et leurs indications.

Un retard ne bloque pas la sélection manuelle d'un joueur. Le verrouillage habituel de 20 h 30 reste appliqué. `delayed` et `arrivalTime` concernent l'arrivée après 21 h ; l'ancien champ `late` conserve son sens d'inscription après le verrouillage. Les données existantes sans les deux nouveaux champs sont acceptées sans migration. Les Squad Leads peuvent aussi signaler leur propre retard et le conserver en modifiant la composition de leur squad.

L'heure est normalisée en HH:mm, facultative, avec prise en charge des arrivées après minuit. Les entrées invalides sont refusées. Le choix reste limité à la propre identité authentifiée par l'interaction Discord signée.

## Vérification

284 tests automatisés réussis. Les six nouveaux contrôles couvrent : disponibilité à la sélection avant verrouillage, maintien de l'attente sans sélection automatique, indication avant et après affectation, retrait du retard sans retrait du poste, conservation par un chef qui modifie sa squad, indépendance du verrouillage, lecture des anciennes données, formats d'heure, bouton et valeurs préremplies, limites des composants, conservation des 16 marqueurs dans une longue liste, parcours du contrôleur via formulaire privé et rechargement du stockage.

Les champs du formulaire respectent les limites de la [référence officielle des composants Discord](https://github.com/discord/discord-api-docs/blob/main/developers/components/reference.mdx#label). Les interactions et réponses privées sont simulées dans les tests ; l'ouverture et la soumission par un véritable utilisateur dans Discord ne sont pas revendiquées comme testées.

Traces : `artifacts/discord-delay-all-tests.txt`, `artifacts/discord-delay-focused.txt`.

Livraison du bot seulement. Le client Windows 0.31.0, l'API et LiveKit restent sur leurs versions actuelles. La note est ajoutée au site et à GitHub sans remplacement d'un installeur publié. Les notes embarquées dans les clients existants seront reprises lors d'une prochaine livraison cliente.

## Mise en service du 12 décembre 2026

Bot activé dans `/opt/hexagone-discord/releases/0.3.2-20261212`. Sauvegarde privée préalable : `/var/backups/hexagone/bot-0.3.2-20261212`. Service prêt ; le bouton En retard est présent dans le message du jour vérifié par l'API Discord. L'identifiant du message reste inchangé, les quatre inscriptions et les affectations précédentes sont conservées. Le message est actualisé par le chemin habituel sans nouveau ping.

L'API reste sur `0.31.0-discord-031`, sans redémarrage. LiveKit conserve son PID 2053231. Notes du site et de GitHub actualisées ; les deux flux signés, liens d'installeur et 47 notes restent cohérents. Copie privée synchronisée avec les sources publiées.
