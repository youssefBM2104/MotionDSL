# MotionDSL

Langage textuel d'animations vectorielles, compilé en [Lottie](https://lottie.github.io/). La syntaxe est décrite dans [`docs/syntax.md`](docs/syntax.md).

> **État :** squelette du projet. Seule la déclaration `animation "Nom"` est reconnue ; les exemples de `examples/` ne sont pas encore lisibles.

## Démarrer

Prérequis : Node.js 22.22.2+, 24.15+ ou 26+.

```sh
npm install     # installe les dépendances
npm run build   # génère le parseur, vérifie les types et compile
npm test        # lance les tests
```

Pour essayer l'éditeur : ouvrir le dossier dans VS Code, appuyer sur `F5`, puis ouvrir un fichier `.motion` dans la fenêtre qui s'affiche.

Autres commandes : `npm run lint`, `npm run watch`, `node bin/cli.js --help`.

## Organisation

| Dossier | Contenu |
|---|---|
| `src/language/` | grammaire, noms, validation, serveur de langage |
| `src/compiler/` | calcul du temps et génération Lottie |
| `src/cli/` | commande `motion` |
| `src/extension/` | extension VS Code |
| `test/` | tests Vitest |

`src/language/generated/` et `syntaxes/` sont produits par `npm run langium:generate` : ne pas les modifier à la main.
