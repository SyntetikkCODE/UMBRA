# Bot Discord 0.2.0 — composition et panneau quotidien

Publié le 10 décembre 2026. La mise à jour concerne uniquement le service Discord ; l'application Windows et l'API restent en 0.27.0.

- Formulaire unique de création et modification : nom, type, rôle du chef, composition par quantités. `Builders 5` et `Pilote 3` ajoutent huit places à celle du chef. Les noms affichés des rôles font autorité ; quantités invalides et dépassement des quinze places supplémentaires sont refusés.
- Un seul panneau quotidien avec les joueurs et places libres en liste verticale, badge du chef et neuf émojis d'application issus des icônes de HEXAGONE. Les grandes compositions sont réparties en pages dans le même message, sans perdre de poste et en respectant les limites Discord.
- Mention `@everyone` limitée à la publication initiale. Les mises à jour et redémarrages ne déclenchent pas de nouveau ping. La permission effective de mention a été vérifiée avant déploiement. Le guide de liaison est placé dans son formulaire privé.
- 244 tests passent : quantités et libellés, soumission complète jusqu'à l'affectation dans une API isolée, compositions existantes, limites du panneau et pagination sans perte, notification unique et migration des cartes séparées après confirmation du panneau.
- Neuf émojis créés dans l'application Discord par l'API officielle, sans modifier les permissions du serveur.
- Déploiement distinct `/opt/hexagone-discord/releases/0.2.0-20261210`, une instance PM2. Sauvegarde privée préalable de la configuration et des disponibilités dans `/var/backups/hexagone/discord-0.2.0-20261210`.
- Vérification via l'API Discord : service prêt, même message quotidien, un seul embed contenant la squad existante et sa liste verticale avec émojis, trois inscrits conservés. Une ancienne carte archivée puis supprimée, absence de doublon confirmée. API et serveur vocal non redémarrés ; PID LiveKit 2053231 conservé.

La session web Discord a expiré pendant la vérification : le rendu final et le nouveau formulaire n'ont pas été inspectés visuellement dans cette session. Les données du message publié ont été contrôlées directement auprès de Discord ; la création par quantités passe les tests d'intégration. Le prochain ping de 10 h n'a pas encore été observé en production.

Références : [limites des embeds et mentions](https://docs.discord.com/developers/resources/message), [émojis d'application](https://docs.discord.com/developers/resources/emoji).
