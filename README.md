# Annabelle scraper

Surveille les prestations de l'institut Anna'belle (Colmar) sur [Planity](https://www.planity.com/anna-belle-institut-68000-colmar) et envoie sur Discord les prestations ajoutées, supprimées ou modifiées (prix, durée, description).

## Fonctionnement

1. Puppeteer ouvre la page, déplie chaque catégorie (« Voir plus ») et lit les prestations.
2. Le résultat est comparé à `snapshot.json`, le dernier état connu.
3. En cas de changement, un message est envoyé sur Discord, puis `snapshot.json` est mis à jour et commité. L'historique git du fichier sert d'historique des prix.

Garde-fous : si aucune prestation n'est trouvée, ou moins de la moitié de la fois précédente (page bloquée, ou Planity qui a changé sa page), le script échoue sans rien enregistrer ni envoyer. La page HTML obtenue est alors disponible dans l'artifact `debug-page` du job GitHub Actions.

## Structure

| Fichier | Rôle |
| --- | --- |
| `src/index.js` | Point d'entrée : scraping, comparaison, notification, sauvegarde |
| `src/scrape.js` | Lecture de la page Planity avec Puppeteer |
| `src/snapshot.js` | Format, normalisation, lecture et écriture du snapshot |
| `src/diff.js` | Détection des ajouts, suppressions et modifications |
| `src/discord.js` | Mise en forme et envoi des messages Discord |
| `src/config.js` | URL, sélecteurs CSS, délais |

## Utilisation locale

Prérequis : Node.js 22.12 ou plus récent.

```powershell
npm ci
```

```powershell
npm test
```

```powershell
npm start
```

Sans `DISCORD_WEBHOOK_URL`, les changements sont seulement affichés dans la console.

Variables d'environnement facultatives :

| Variable | Défaut | Rôle |
| --- | --- | --- |
| `DISCORD_WEBHOOK_URL` | — | Webhook Discord à notifier |
| `SNAPSHOT_FILE` | `snapshot.json` | Snapshot de référence |
| `DEBUG_HTML_FILE` | `debug-page.html` | Copie de la page lue |
| `MIN_RATIO` | `0.5` | Part minimale de prestations par rapport à la fois précédente (`0` désactive le garde-fou) |
| `PLANITY_URL` | page de l'institut | Page à surveiller |

## GitHub Actions

Le workflow `.github/workflows/scrape-annabelle.yml` :

- lance les tests à chaque push sur `develop` et à chaque pull request ;
- lance le scraping chaque jour à minuit UTC, ou à la demande (« Run workflow ») ;
- a besoin du secret `DISCORD_WEBHOOK_URL`.

## Si le scraping casse

Planity génère ses classes CSS (`service-module_price-pLu8r`…). Le script ne s'appuie que sur leur préfixe stable (`service-module_price`), défini dans `src/config.js`. Si Planity renomme ses composants, il faut ouvrir la page de debug et mettre à jour ces sélecteurs.
