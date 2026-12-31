# Contribuer à MotionDSL

Le découpage du travail (cartes, labels, sprints) est décrit dans l'issue #34, « Guide du kanban ».

## Règles

- **Jamais de commit direct sur `main`** : tout passe par une pull request.
- **Une PR par issue**, avec `Closes #N` dans sa description : l'issue se ferme à la fusion.
- **Relecture par un autre membre** : une approbation est nécessaire pour fusionner.
- **CI verte** : une PR dont la CI est rouge n'est pas fusionnée.

## Prendre une carte

1. Choisir une carte dont toutes les dépendances sont fermées, et se l'assigner.
2. Créer une branche depuis `main` à jour :

   | Type | Nom | Exemple |
   |---|---|---|
   | carte du kanban | `feat/<id>-<sujet>` | `feat/g01-scene` |
   | correction | `fix/<sujet>` | `fix/duree-negative` |

3. Développer, avec les tests de la carte.
4. Ouvrir la PR et demander une relecture.

## Avant d'ouvrir une PR

Lancer les mêmes commandes que la CI ([`.github/workflows/ci.yml`](.github/workflows/ci.yml)) :

```sh
npm ci
npm run build
npm run lint
npm test
```

## Une carte est finie quand

- tous ses critères d'acceptation sont cochés ;
- les tests sont ajoutés et verts ;
- la PR est relue et approuvée par un autre membre.
