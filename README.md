# Mes widgets Claude

Sauvegarde des widgets d'écran d'accueil créés avec Claude (iPhone / iPad, iOS 26.4 ou plus récent).

| Dossier | Widget | Lien |
|---|---|---|
| `demineur/` | Démineur jouable | https://claude.ai/artifact/L5GC5ii4ruRxsMnMfQTJdA |
| `animal/` | Animal virtuel (nourrir, jouer, laver) | https://claude.ai/artifact/1h4YhmBGdvLbLRbDJZmBtM |
| `courses/` | Liste de courses triée par rayon | https://claude.ai/artifact/LR14FJ7rzEQzQpCETh3pUQ |
| `mot-du-jour/` | Un mot par jour, anglais ou français, 3 niveaux | https://claude.ai/artifact/FVjmsPL4RuxHy7eBsfA8cG |
| `ephemeride/` | Tous les événements historiques du jour, page par page, façon une de journal | https://claude.ai/artifact/Df4awNr8MgJYQWuv7ztW9V |
| `defi-photo/` | 3 propositions de défi photo par jour : thème, objet, couleur, technique, contrainte, nature ou ville | https://claude.ai/artifact/NA7pYSJjNWjysEB1V7eebt |

Chaque dossier contient :
- `widget.js` : le code du widget
- `widget.json` : son nom, sa description et ses réglages
- `data.json` (liste de courses seulement) : la liste d'articles

## Sur un nouveau téléphone

Les widgets sont liés à ton compte Claude. Sur un nouveau téléphone, connecte-toi avec le même compte dans l'app Claude, puis ajoute les widgets Claude à l'écran d'accueil (appui long, Modifier, Ajouter un widget, Claude). Les liens ci-dessus rouvrent chaque widget.

Si un widget a disparu, donne ce dossier à Claude et demande-lui de recréer le widget à partir de `widget.js` et `widget.json`.

Les scores, les cases cochées et l'état de l'animal sont gardés sur le téléphone : ils ne sont pas dans ce dépôt.
