# Makla Time

Une app web en français, pensée pour le téléphone, pour préparer la nourriture du lendemain à partir de ses plats favoris et des ingrédients nécessaires.

## Ce que fait l'app

- Afficher les plats favoris avec leurs ingrédients et les remplacements possibles.
- Choisir une viande, cocher ce qu'on a à la maison et voir les plats réalisables, puis ceux auxquels il manque un ou deux ingrédients.
- Chercher un plat par son nom ou sa catégorie.
- Choisir le plat de demain et le retrouver en haut de l'accueil.
- Rappeler ce qu'il faut préparer la veille, quand le plat l'indique.
- Cocher ce qu'on a déjà, puis obtenir la liste de courses par rayon pour le nombre de personnes voulu (écran « Demain »).

## Lancer l'app

Il n'y a rien à installer à part Python 3. Depuis le dossier du projet :

```sh
python3 -m http.server 8000
```

Puis ouvrir <http://localhost:8000>. Ouvrir `index.html` par un double-clic ne suffit pas : le navigateur bloque alors la lecture de `plats.json`.

## Fichiers

| Fichier | Rôle |
| --- | --- |
| `index.html` | Page d'accueil |
| `styles.css` | Styles |
| `app.js` | Affichage des plats et choix du lendemain |
| `images.js`, `images/` | Images des plats et des ingrédients |
| `trouver.js` | Accueil : plats réalisables avec ce qu'on a |
| `demain.html`, `demain.css`, `demain.js` | Écran « Demain » : ingrédients, courses et préparation de la veille |
| `plats.json` | Liste des plats et des ingrédients |

## Format de `plats.json`

Les quantités sont données pour `portions_base` personnes.

- `unites` : abréviation vers nom affiché (`cas` donne « c. à soupe »).
- `placard_de_base` : ingrédients supposés toujours disponibles.
- `ingredients` : dictionnaire d'identifiants, avec le nom et le rayon de chacun.
- `plats` : la liste des plats, sur ce modèle :

```json
{
  "id": "poulet_riz",
  "nom": "Poulet et riz",
  "categorie": "poulet",
  "a_tester": false,
  "viande": { "id": "blanc_poulet", "qte": 300, "unite": "g" },
  "indispensables": [
    { "id": "riz", "qte": 160, "unite": "g", "ou": [{ "id": "pates", "qte": 200, "unite": "g" }] }
  ],
  "optionnels": ["persil"],
  "note": "",
  "temps_preparation_min": 10,
  "temps_cuisson_min": 20,
  "la_veille": ["Faire mariner le poulet"]
}
```

`viande` peut valoir `null`, et `ou` liste les remplacements possibles. Les trois derniers champs sont facultatifs.

## Données

Le choix du lendemain reste dans le navigateur (`localStorage`, clé `makla.demain`, par exemple `{"platId":"poulet_riz","date":"2026-01-31"}`). Les cases cochées et le nombre de personnes sont sous la clé `makla.demain.details`. L'écran « Demain » précoche les ingrédients listés sous `makla.maison` (par exemple `["blanc_poulet","riz"]`). Rien n'est envoyé à un serveur. Seules les polices sont chargées depuis Google Fonts.

## Images

Les images viennent de Fluent Emoji (Microsoft, licence MIT), voir `images/LICENCE.md`. `images.js` associe chaque plat et chaque ingrédient à son image. Sans association, l'image de la catégorie ou du rayon est utilisée.

Ce dépôt est public : ne rien y mettre de personnel.
