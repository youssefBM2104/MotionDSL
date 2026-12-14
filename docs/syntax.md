# MotionDSL — syntaxe M1

Périmètre de la Milestone 1. Ce qui n'est pas décrit ici n'existe pas encore dans le langage (voir [Hors M1](#hors-m1)).

## Principes

- DSL externe à blocs `{ }`, insensible à l'indentation et aux retours à la ligne.
- Mots-clés en minuscules avec `_` (`fade_in`, `stroke_width`).
- Unités obligatoires : durées (`500ms`, `1.5s`) et angles (`90deg`).
- Un effet s'écrit toujours `effet cible [paramètres] [durée] [modificateurs]`.
- Les noms se résolvent indépendamment de l'ordre de déclaration.
- Repère : origine en haut à gauche, x vers la droite, y vers le bas, en pixels.

## Structure d'un fichier

```
animation "Nom"        // obligatoire, en premier
palette { ... }        // 0..1
style nom { ... }      // 0..*
scene { ... }          // exactement 1
```

## Jetons

| Jeton | Forme | Exemples |
|---|---|---|
| Commentaire | `// …` ou `/* … */` | |
| Identifiant | lettre, puis lettres, chiffres, `_` ; `-` autorisé entre deux caractères | `logo`, `bras-droit` |
| Nombre | `-? chiffres (.chiffres)?` | `12`, `-4.5` |
| Durée | nombre + `ms` \| `s` | `300ms`, `1.5s` (normalisée en ms) |
| Angle | nombre + `deg` | `90deg` (sens horaire) |
| Pourcentage | nombre + `%` | `50%` (= 0.5) |
| Dimension | entier `x` entier | `400x300` (= `(400, 300)`) |
| Vecteur | `(nombre, nombre)` | `(200, 150)` |
| Couleur | `#RRGGBB` | `#2E7D32` |
| Chaîne | `"…"` avec `\"` et `\\` | |
| Référence | identifiants séparés par `.` | `perso.tete` |

## Définitions globales

```
animation "Validation"

palette {
  primary: #2E7D32
  ink: #1B1B1B
}

style trait { stroke: primary, stroke_width: 6 }
style trait_fin extends trait { stroke_width: 2 }
```

- **palette** : couleurs nommées, utilisables partout où une couleur est attendue.
- **style** : propriétés `fill`, `stroke` (couleur) et `stroke_width` (nombre ≥ 0). `extends` hérite du parent et ne redéfinit que ce qui est écrit.

## Scène

```
scene {
  size: 400x300
  duration: 3s
  fps: 30
  background: #FFFFFF
  // éléments…
  // timeline { … }   (en dernier)
}
```

| Propriété | Type | Défaut |
|---|---|---|
| `size` | Vec2 entier | obligatoire |
| `duration` | Durée | durée calculée de la timeline |
| `fps` | entier 1..120 | 30 |
| `background` | Couleur | transparent |

Les propriétés se séparent par un retour à la ligne ou une virgule. L'ordre des éléments fixe l'empilement : le dernier déclaré est dessiné au-dessus.

## Éléments

Forme générale : `<sorte> <id> { <propriété>: <valeur>, … }`. L'`id` est obligatoire et unique dans la scène.

### Propriétés communes

| Propriété | Type | Défaut |
|---|---|---|
| `position` | Vec2 | `(0, 0)` — position de l'ancrage dans le repère du parent |
| `anchor` | Vec2 | `(0, 0)` — centre de rotation et d'échelle |
| `scale` | Nombre ou Vec2 | `1` (`1.5` vaut `(1.5, 1.5)`) |
| `rotation` | Angle | `0deg` |
| `opacity` | Nombre ou % dans [0, 1] | `1` |
| `style` | nom de style | aucun |
| `fill`, `stroke` | Couleur | hérité, sinon aucun |
| `stroke_width` | Nombre | hérité, sinon `1` |

Résolution du style : propriété inline > `style` (et sa chaîne `extends`) > groupe parent > défaut.

### Formes

| Sorte | Propriétés propres | Remarque |
|---|---|---|
| `rect` | `size` (oblig.), `corner_radius` (déf. 0) | centré sur l'ancrage |
| `ellipse` | `size` (oblig.) | centrée sur l'ancrage |
| `line` | `from`, `to` (oblig.) | |
| `path` | `d` (oblig.) | commandes SVG `M L C Z` (majuscules) dans le repère de l'élément ; `Z` ferme le tracé |

### Groupe

```
group perso {
  position: (200, 180)
  fill: primary
  ellipse tete  { size: 60x60, position: (0, -70) }
  rect    corps { size: 50x80, corner_radius: 10 }
}
```

Contient des éléments (y compris des groupes), positionnés dans son repère. Ses propriétés s'appliquent à ses enfants. Un enfant se désigne par référence qualifiée : `perso.tete`.

## Timeline

Au plus une `timeline` par scène, en dernier. Son contenu est une **séquence implicite**.

```
timeline {
  fade_in titre
  parallel stagger 150ms {
    scale_in a
    scale_in b
  }
  move_to titre to: (300, 50) 800ms ease_in_out delay 100ms
}
```

### Effets

| Effet | Paramètres | Durée | Easing | Animé |
|---|---|---|---|---|
| `fade_in` | — | 300ms | ease_out | opacité 0 → déclarée |
| `fade_out` | — | 300ms | ease_in | opacité courante → 0 |
| `draw` | — | 600ms | ease_in_out | tracé 0 % → 100 % (trim path) |
| `scale_in` | `from: Nombre = 0` | 400ms | overshoot | échelle `from` → déclarée |
| `pulse` | `amount: Nombre = 1.15` | 300ms | ease_in_out | échelle s → s × amount → s |
| `move_to` | `to: Vec2` (oblig.) | 500ms | ease_in_out | position courante → `to` |
| `rotate` | `to: Angle` (oblig.) | 500ms | ease_in_out | rotation courante → `to` |
| `bounce` | `height: Nombre = 20`, `count: entier = 2` | 600ms | ease_out | y : `count` rebonds, hauteur ÷ 2 à chaque fois |
| `shake` | `amplitude: Nombre = 8`, `count: entier = 3` | 400ms | linear | x : ± `amplitude`, `count` allers-retours |

- **Valeur courante** : valeur de la propriété au début de l'effet, compte tenu des effets précédents.
- **État initial** : si le premier effet d'un élément est `fade_in`, `scale_in` ou `draw`, l'élément est caché (opacité 0, échelle `from`, tracé 0 %) jusqu'à cet effet. Sinon il est visible dès t = 0.

### Modificateurs

Après la durée, dans n'importe quel ordre, chacun au plus une fois.

| Modificateur | Effet |
|---|---|
| `linear` `ease_in` `ease_out` `ease_in_out` `overshoot` | remplace l'easing (effets uniquement) |
| `delay <durée>` | attente avant le démarrage |
| `repeat <n>` | joue n fois (n ≥ 1) |
| `alternate` | avec `repeat`, une lecture sur deux à l'envers |

### Composition

- `sequence [mods] { … }` : chaque enfant démarre à la fin du précédent ; durée = somme.
- `parallel [stagger <durée>] [mods] { … }` : l'enfant n démarre à n × stagger ; durée = fin la plus tardive.
- `delay`, `repeat`, `alternate` s'appliquent aussi aux blocs, pas l'easing.
- Durée d'un nœud = `delay + durée × repeat`.
- Limite : le temps est un arbre ; impossible de synchroniser deux branches autrement que par `delay`.

### Easings (Bézier cubique, comme CSS)

| Easing | Points de contrôle |
|---|---|
| `linear` | (0, 0, 1, 1) |
| `ease_in` | (0.42, 0, 1, 1) |
| `ease_out` | (0, 0, 0.58, 1) |
| `ease_in_out` | (0.42, 0, 0.58, 1) |
| `overshoot` | (0.34, 1.56, 0.64, 1) |

## Grammaire EBNF

`[ ]` optionnel, `{ }` répétition, terminaux entre guillemets, jetons en MAJUSCULES.

```ebnf
Program    = "animation" STRING { Palette | Style } Scene { Palette | Style } ;
Palette    = "palette" "{" { IDENT ":" COLOR [ "," ] } "}" ;
Style      = "style" IDENT [ "extends" IDENT ] "{" { Prop [ "," ] } "}" ;
Scene      = "scene" "{" { Prop [ "," ] | Element } [ Timeline ] "}" ;

Element    = Shape | Group ;
Shape      = ( "rect" | "ellipse" | "line" | "path" ) IDENT "{" { Prop [ "," ] } "}" ;
Group      = "group" IDENT "{" { Prop [ "," ] | Element } "}" ;
Prop       = IDENT ":" Value ;

Timeline   = "timeline" "{" { TimeItem } "}" ;
TimeItem   = Sequence | Parallel | Effect ;
Sequence   = "sequence" { BlockMod } "{" { TimeItem } "}" ;
Parallel   = "parallel" [ "stagger" DURATION ] { BlockMod } "{" { TimeItem } "}" ;
Effect     = EFFECT Ref { IDENT ":" Value } [ DURATION ] { EASING | BlockMod } ;
BlockMod   = "delay" DURATION | "repeat" INT | "alternate" ;

Value      = NUMBER | PERCENT | DURATION | ANGLE | COLOR | STRING | BOOL | Vec2 | Ref ;
Vec2       = "(" NUMBER "," NUMBER ")" | DIM ;
Ref        = IDENT { "." IDENT } ;

EFFECT     = "fade_in" | "fade_out" | "draw" | "scale_in" | "pulse"
           | "move_to" | "rotate" | "bounce" | "shake" ;
EASING     = "linear" | "ease_in" | "ease_out" | "ease_in_out" | "overshoot" ;
```

Note Langium : `DIM`, `DURATION`, `ANGLE` et `PERCENT` doivent être déclarés avant `NUMBER` et `IDENT` pour que `400x300` ou `300ms` restent un seul jeton.

## Validation

La grammaire accepte plus que le langage valide ; le validateur vérifie le reste. **E** = erreur (pas de génération), **W** = avertissement.

| Règle | |
|---|---|
| Au plus une `palette` ; exactement une `scene` | E |
| Nom en double (couleur, style, id dans un même conteneur) | E |
| Référence introuvable (couleur, style, cible d'effet) | E |
| Cycle d'héritage de styles | E |
| Propriété inconnue pour la sorte d'élément, propriété obligatoire absente, type incorrect | E |
| `size` ≤ 0, `fps` hors 1..120, `opacity` hors [0, 1], `stroke_width` < 0 | E |
| `d` de path invalide (commande hors `M L C Z`) | E |
| `line` sans `stroke` | W |
| Paramètre d'effet inconnu, manquant ou mal typé | E |
| `draw` sur un élément sans `stroke` ou sur un `group` | E |
| Modificateur répété ; easing sur `sequence` / `parallel` | E |
| `repeat` < 1 ; `alternate` sans `repeat` | E ; W |
| Deux effets animant la même propriété du même élément sur des intervalles qui se chevauchent | E |
| Timeline plus longue que `duration` (fin coupée) | W |
| Style ou couleur déclaré mais jamais utilisé | W |

## Exemples

- [`examples/coche.motion`](../examples/coche.motion) — coche animée (draw, pulse, palette, style)
- [`examples/logo-formes.motion`](../examples/logo-formes.motion) — logo construit en groupe de formes
- [`examples/stagger.motion`](../examples/stagger.motion) — apparition en cascade, repeat / alternate, bounce, shake

## Hors M1

- **Plus tard dans le MVP** : `asset`, `component`, `use`, `play`, `transition`.
- **Hors MVP** : `keyframes`, `override`.
