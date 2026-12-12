# HEXAGONE 0.31.0 — choix des joueurs et combinaisons

## Discord — bot 0.3.0

Une inscription, une ouverture de squad ou l'ajout de postes ne placent plus de joueur automatiquement. Le Squad Lead ouvre « Gérer mes joueurs », choisit un poste libre et un inscrit, puis confirme. Il peut aussi retirer un membre. Les candidats sont triés par nom, présentés par pages de 25 et accompagnés de leurs préférences. Le chef choisit le poste, même si la préférence initiale était différente.

Les contrôles utilisent l'identité et les rôles de l'interaction Discord signée. Seul le chef de la squad avec le rôle Discord Squad Lead peut agir. Un joueur non lié, déjà affecté à une temporaire, déjà sélectionné ailleurs ou chef d'une autre squad n'est pas proposé. La confirmation vérifie à nouveau la disponibilité. Une squad reprise dans HEXAGONE reste protégée et doit y être modifiée. Les changements manuels existants ne sont pas écrasés.

Les affectations déjà confirmées avant cette livraison sont conservées et migrées en sélections explicites. Une ancienne répartition automatique seulement préparée, mais jamais appliquée, n'est pas considérée comme un choix du chef. Le message quotidien existant est actualisé sans nouvel envoi ni ping supplémentaire.

À 20 h 30 (Paris), les inscrits d'avant le verrouillage encore sans squad temporaire sont regroupés en infanterie. Les comptes non liés ne sont pas affectés. Leur rôle déclaré est conservé. Chaque groupe contient au plus 16 joueurs ; plusieurs squads de renforts sont créées si nécessaire. Elles ont `leaderId: null` et `awaitingLeader: true`, avec un administrateur comme responsable de création. Le staff nomme ensuite un chef dans l'app. Une affectation à un poste ne nomme pas implicitement de chef dans ces squads.

Les renforts rejoignent l'opération du soir prévue à 21 h avec les squads préparées. Cette transaction est idempotente et ne déplace aucun joueur déjà placé dans une temporaire. Les arrivées après le verrouillage restent traitées par les joueurs et le staff dans HEXAGONE. L'opération n'est pas recréée après sa suppression.

## Application — combinaisons

Les touches de communication et les actions personnalisées acceptent Ctrl, Alt, Maj et Windows combinés à une touche, par exemple Alt + 1 ou Ctrl + C. La capture souris accepte aussi les modificateurs. Les raccourcis simples et les boutons de manette existants sont conservés.

La lecture globale suit les appuis et relâchements. Une combinaison nécessite ses modificateurs ; elle ne déclenche pas la touche seule. Relâcher le modificateur avant la touche ne déclenche pas ensuite un raccourci simple sur cette même touche. Les répétitions ne redéclenchent pas une action. Les modificateurs droits peuvent activer les combinaisons génériques. La correction AZERTY de ² fonctionne également dans une combinaison ; les conflits sont refusés après cette conversion.

## Vérification

- 273 tests automatisés réussis. Les anciennes attentes d'affectation automatique ont été remplacées par le choix explicite. Contrôles supplémentaires : autorisation du chef, poste/joueur déjà pris, pas de remplissage après retrait, conservation des affectations confirmées à la migration, pagination de 32 candidats, verrouillage, création de renforts sans chef, séparation de 17 joueurs en 16 + 1, nomination par le staff et reprise sans doublon.
- Parcours complet du contrôleur Discord avec interaction simulée : inscription en attente, création de squad sans placement, sélection du poste et du joueur, application réelle au stockage HEXAGONE puis verrouillage. Les signatures HTTP, réponses différées et protections des comptes restent couvertes.
- À quatre clients isolés sur l'écran de droite, en source puis sur l'exécutable final : capture Alt + F6 et Ctrl + F7, transmission via le hook global pendant que l'app est masquée, audio reçu par les squads ciblées et silence ailleurs, briefing commun, changement de destinataire et conservation après suppression/recréation de squad. Les événements de clavier sont injectés dans le hook de test, sans frappes envoyées au bureau Windows.
- Régression manette sur l'exécutable final : capture dans Radio, communications et actions personnalisées, maintien et relâchement. L'entrée physique manette est simulée ; la réception audio passe par LiveKit local.
- Sources des raccourcis, modèle et notes comparés à l'ASAR, version 0.31.0 vérifiée. Contrôles publics et cohérence des 47 notes réussis.

Traces : `artifacts/031-all-tests.txt`, `artifacts/personal-radio-UME9Py`, `artifacts/personal-radio-cwrnrl`, `artifacts/gamepad-yM9lhe`, `artifacts/release-0310.json`.

Installeur : `HEXAGONE-Setup-0.31.0-win64.exe`, 118 743 567 octets. SHA-256 : `de67fa4404ffe2da34fd50ce15f6db0507cb70e0a0e7325e0101be9529e44b1f`.

## Publication du 12 décembre 2026

API 0.31.0 et bot 0.3.0 activés sans joueur en vocal. Sauvegardes privées : `/var/backups/hexagone/server-0.31.0-20261212` et `/var/backups/hexagone/bot-0.3.0-20261212`. Les fichiers des comptes et discussions sont restés identiques pendant le redémarrage de l'API : 49 comptes, 10 squads et 1 opération conservés. LiveKit conserve son PID 2053231.

Vérification réelle du bot : service prêt, 2 inscrits et 1 squad pour ce jour, affectation confirmée conservée, même identifiant de message quotidien et présence du bouton « Gérer mes joueurs » dans le message existant. Aucun renvoi du message quotidien n'a été effectué. Le regroupement de 20 h 30 est couvert par les tests avec horloge contrôlée ; son exécution réelle du soir n'est pas encore observée.

Installeur et site publiés, flux signés et téléchargements directs vérifiés sur les deux domaines, redirections historiques et 47 notes cohérentes. Sources publiées sur GitHub.
