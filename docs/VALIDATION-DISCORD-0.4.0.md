# Tableau de bord du bot — 14 décembre 2026

## Fonctionnement livré

Interface web sur https://hexagone.lotus-order.fr/bot/ : vue d’ensemble du service et de la soirée, inscrits recherchables, attente, retards, squads, configuration de la publication quotidienne et journal d’administration. Les informations viennent du stockage du bot et du snapshot courant de l’API ; aucun compte de démonstration n’est injecté. Les identifiants Discord de serveur, salon et rôle restent en lecture seule. La pause de publication ne retire pas un message déjà envoyé. Le bouton ne déclenche pas de publication immédiate ; le cycle habituel applique le réglage.

Les modules Accueil, Tickets et Vocaux temporaires sont présentés « À venir ». Ils n’interviennent pas encore dans Discord et ne remplacent pas DraftBot. Leur navigation est définie par un registre dans le client web. La page Soirées permet la consultation ; les chefs continuent de choisir leurs joueurs dans Discord.

Inter et Lucide réutilisent les ressources libres déjà présentes dans le projet. L’interface s’adapte aux petites largeurs, respecte la préférence de réduction des animations et conserve les champs, le focus et le défilement lors des actualisations partielles toutes les 20 secondes. Aucune fenêtre de test n’a été ouverte sur l’écran principal.

## Accès et données

Les mots de passe existants sont vérifiés par le composant Accounts, dans une instance indépendante qui lit le fichier courant de l’API. Elle ne crée pas de session d’application, ne déconnecte pas les clients et n’écrit pas les comptes. Un fichier courant `hex-accounts.json` est exigé à l’activation pour éviter une migration de nom implicite. Chaque requête protégée relit les droits admin et la version du mot de passe.

Les sessions web expirent après 12 heures et sont conservées en mémoire sous empreinte SHA-256 du jeton aléatoire. Cookie `__Host-hex_bot`, Secure, HttpOnly, SameSite Strict, Path=/ ; aucun mot de passe ou jeton dans le stockage du navigateur. Les requêtes d’écriture vérifient l’origine exacte, un jeton CSRF et la révision des réglages. Le nombre de connexions simultanées en attente et les tentatives par IP sont bornés. Le proxy local écrase X-Real-IP ; aucune adresse fournie par un client public n’est utilisée directement.

Le serveur ne fournit qu’une liste fixe de ressources publiques. Pas de route de lecture de fichiers arbitraires. CSP sans scripts intégrés, refus des frames, absence de cache et d’indexation. La règle Nginx `/bot/` possède sa CSP distincte de celle du site de téléchargement et évite les en-têtes en double.

Seul `dailyEnabled` peut être modifié. Les écritures passent par la file du contrôleur et un remplacement atomique de la configuration privée, avec préservation des secrets et détection de conflit. Le journal conserve au plus 500 connexions, déconnexions et modifications effectuées via ce tableau de bord ; il ne prétend pas contenir les événements Discord antérieurs. Références de conception : [sessions OWASP](https://cheatsheetseries.owasp.org/cheatsheets/Session_Management_Cheat_Sheet.html), [CSRF OWASP](https://cheatsheetseries.owasp.org/cheatsheets/Cross-Site_Request_Forgery_Prevention_Cheat_Sheet.html).

## Vérification

- Suite complète : **287 tests réussis**. Après les derniers ajustements de sécurité, **23 tests ciblés réussis**, incluant les interactions Discord signées.
- Tests du dashboard : refus des comptes non admins, sessions distinctes, expiration, déconnexion, retrait de droits et changement de version de mot de passe ; refus de mauvaise origine et de CSRF absent, limites de requêtes, ressources autorisées, absence de données privées dans les réponses et le journal ; persistance et conflits des réglages, conservation exacte des comptes et des inscriptions pendant les modifications.
- Chrome sans fenêtre : compte membre refusé, compte admin accepté, données réelles de la fixture isolée, recherche et filtres, réglage enregistré et repris après rechargement, champs non enregistrés/focus/défilement préservés pendant l’actualisation, modules à venir, journal, largeur mobile, cookie HttpOnly et déconnexion.
- Production : HTTPS, redirection `/bot` vers `/bot/`, chargement des scripts/police/logo sans erreur de CSP, formulaire affiché, API anonyme refusée (401), origine étrangère refusée (403), fichiers privés inaccessibles. Aucun compte de test n’a été créé en production ; le parcours authentifié complet a été vérifié avec de vrais comptes temporaires locaux, pas avec les identifiants d’un utilisateur en production.

Traces locales : `artifacts/dashboard-040/{all-tests.txt,focused.txt,ui.txt,live.txt}` et captures dans le même dossier. Les tests utilisent une configuration et un stockage temporaires, sans publier de message Discord.

## Mise en service

Bot activé dans `/opt/hexagone-discord/releases/0.4.0-20261214`. Sauvegarde privée préalable : `/var/backups/hexagone/bot-0.4.0-20261214` (configuration, disponibilités, comptes et configuration Nginx). Le proxy Nginx a été testé avant rechargement. Le contrôle de reprise confirme le même message quotidien, les **15 inscriptions**, les squads et les affectations existantes, ainsi que les identifiants de connexion inchangés. Le redémarrage n’envoie pas de deuxième message ni de nouveau ping.

API maintenue sur `0.31.0-discord-031`, sans redémarrage. LiveKit conserve le PID 2053231. Aucun installeur Windows n’est remplacé : le client reste en 0.31.0. La note du tableau de bord est ajoutée au site et à GitHub ; les notes embarquées seront reprises lors d’une prochaine livraison cliente.
