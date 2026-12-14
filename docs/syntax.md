# MotionDSL — syntaxe du MVP

Syntaxe complète du MVP. Les constructions marquées **(après M1)** font partie du MVP mais ne sont pas implémentées dans la Milestone 1. Ce qui est hors MVP est listé à la [fin](#hors-mvp).

## Principes

- DSL externe à blocs `{ }`, insensible à l'indentation et aux retours à la ligne.
- Mots-clés en minuscules avec `_` (`fade_in`, `stroke_width`) ; types de paramètres avec une majuscule (`Color`, `Number`).
- Unités obligatoires : durées (`500ms`, `1.5s`) et angles (`90deg`).
- Un effet s'écrit toujours `effet cible [paramètres] [durée] [modificateurs]`.
- Les noms se résolvent indépendamment de l'ordre de déclaration.
- Repère : origine en haut à gauche, x vers la droite, y vers le bas, en pixels.

## Structure d'un fichier

```
animation "Nom"             // obligatoire, en premier
palette { ... }             // 0..1
style nom { ... }           // 0..*
asset nom: svg "..."        // 0..*   (après M1)
component nom(...) { ... }  // 0..*   (après M1)
scene { ... }               // exactement 1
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
| Booléen | `true`, `false` | |
| Référence | identifiants séparés par `.` | `perso.tete` |

## Définitions globales

### palette et style

```
palette {
  primary: #2E7D32
  ink: #1B1B1B
}

style trait { stroke: primary, stroke_width: 6 }
style trait_fin extends trait { stroke_width: 2 }
```

- **palette** : couleurs nommées, utilisables partout où une couleur est attendue.
- **style** : propriétés `fill`, `stroke` (couleur) et `stroke_width` (nombre ≥ 0). `extends` hérite du parent et ne redéfinit que ce qui est écrit.

### asset (après M1)

```
asset logo: svg "assets/logo.svg"
asset photo: image "assets/equipe.png"
```

Fichier externe, chemin relatif au fichier `.motion`.

- `svg` : converti en formes Lottie natives. Sous-ensemble supporté : `path`, `rect`, `circle`, `ellipse`, `line`, `polygon`, `g` et les attributs `fill`, `stroke`, `stroke-width`, `transform`, `id`. Tout autre élément (texte, dégradé, filtre, masque…) est ignoré avec un avertissement.
- `image` : PNG ou JPG, embarqué en base64 dans le JSON. Animable comme un tout, pas recolorable.

### component (après M1)

```
component badge(color: Color = primary, diametre: Number = 40) {
  ellipse fond  { size: (diametre, diametre), fill: color }
  path    coche { d: "M -8 0 L -2 6 L 9 -6", stroke: #FFFFFF, stroke_width: 3 }

  timeline {
    scale_in fond
    draw coche 400ms
  }
}
```

- **Paramètres** : `nom: Type [= défaut]`. Types : `Number`, `Color`, `Duration`, `Vec2`, `String`, `Style`. Sans défaut, le paramètre est obligatoire.
- **Corps** : les mêmes éléments qu'une scène. Un paramètre s'utilise comme valeur par son nom (`fill: color`), y compris comme coordonnée d'un vecteur (`(diametre, diametre)`, paramètre `Number` uniquement).
- **Timeline locale** (optionnelle) : ne cible que les éléments du composant. Son t = 0 est le démarrage de l'instance (voir `play`).
- Le composant est encapsulé : la scène peut animer une instance comme un tout, mais pas les éléments qu'elle contient.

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

Forme générale : `<sorte> <id> { <propriété>: <valeur>, … }`. L'`id` est obligatoire et unique dans son conteneur (scène, groupe ou corps de composant).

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

### use : placer un asset (après M1)

```
use logo as marque { position: (200, 60), size: 160x50 }
```

Propriétés communes + `size` (défaut : taille naturelle de l'image ou `viewBox` du SVG). Pour un SVG, les parties qui ont un `id` se ciblent par `marque.<id>`. `fill` / `stroke` sont interdits sur une image.

### use : instancier un composant (après M1)

```
use badge as ok1 { position: (100, 220) }
use badge(color: #C62828, diametre: 64) as ko { position: (200, 220) }
```

Même mot-clé que pour un asset : le nom est cherché parmi les assets puis les composants. Arguments passés par nom ; parenthèses omises s'il n'y en a pas. Propriétés communes autorisées.

## Timeline

Au plus une `timeline` par scène ou par composant, en dernier. Son contenu est une **séquence implicite**.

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
- **État initial** : si le premier comportement d'un élément est `fade_in`, `scale_in`, `draw` ou l'entrée d'une `transition`, l'élément est caché (opacité 0, échelle `from`, tracé 0 %) jusqu'à ce comportement. Sinon il est visible dès t = 0.

### Modificateurs

Après la durée, dans n'importe quel ordre, chacun au plus une fois.

| Modificateur | Effet |
|---|---|
| `linear` `ease_in` `ease_out` `ease_in_out` `overshoot` | remplace l'easing (effets et transitions uniquement) |
| `delay <durée>` | attente avant le démarrage |
| `repeat <n>` | joue n fois (n ≥ 1) |
| `alternate` | avec `repeat`, une lecture sur deux à l'envers |

### transition (après M1)

```
transition carte_ko -> carte_ok 500ms {
  exit: fade_out
  enter: scale_in
}
```

Joue `exit` sur l'élément de gauche et `enter` sur celui de droite, en parallèle, pendant la durée de la transition (défaut 400ms). Sans bloc `{ }` : `exit: fade_out`, `enter: fade_in`. Seuls les effets sans paramètre obligatoire sont acceptés. L'élément de droite est caché jusqu'à la transition.

### play (après M1)

```
play ok1
play ko delay 200ms
```

Démarre la timeline locale de l'instance de composant. Sa durée est celle de cette timeline. Une instance absente de tout `play` démarre à t = 0.

> `play` nécessite d'ajouter au modèle de domaine une classe `Play` (sous-classe de `TimeNode`, qui référence une `ComponentInstance`).

### Composition

- `sequence [mods] { … }` : chaque enfant démarre à la fin du précédent ; durée = somme.
- `parallel [stagger <durée>] [mods] { … }` : l'enfant n démarre à n × stagger ; durée = fin la plus tardive.
- `delay`, `repeat`, `alternate` s'appliquent aussi aux blocs et à `play`, pas l'easing.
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
Program    = "animation" STRING { TopLevel } ;
TopLevel   = Palette | Style | Asset | Component | Scene ;
Palette    = "palette" "{" { IDENT ":" COLOR [ "," ] } "}" ;
Style      = "style" IDENT [ "extends" IDENT ] "{" { Prop [ "," ] } "}" ;
Asset      = "asset" IDENT ":" ( "svg" | "image" ) STRING ;
Component  = "component" IDENT [ "(" [ Param { "," Param } ] ")" ]
             "{" { Element } [ Timeline ] "}" ;
Param      = IDENT ":" TYPE [ "=" Value ] ;
Scene      = "scene" "{" { Prop [ "," ] | Element } [ Timeline ] "}" ;

Element    = Shape | Group | Use ;
Shape      = ( "rect" | "ellipse" | "line" | "path" ) IDENT "{" { Prop [ "," ] } "}" ;
Group      = "group" IDENT "{" { Prop [ "," ] | Element } "}" ;
Use        = "use" IDENT [ "(" [ Arg { "," Arg } ] ")" ] "as" IDENT
             [ "{" { Prop [ "," ] } "}" ] ;
Arg        = IDENT ":" Value ;
Prop       = IDENT ":" Value ;

Timeline   = "timeline" "{" { TimeItem } "}" ;
TimeItem   = Sequence | Parallel | Effect | Transition | Play ;
Sequence   = "sequence" { BlockMod } "{" { TimeItem } "}" ;
Parallel   = "parallel" [ "stagger" DURATION ] { BlockMod } "{" { TimeItem } "}" ;
Effect     = EFFECT Ref { IDENT ":" Value } [ DURATION ] { EASING | BlockMod } ;
Transition = "transition" Ref "->" Ref [ DURATION ] { EASING | BlockMod }
             [ "{" [ "exit" ":" EFFECT [ "," ] ] [ "enter" ":" EFFECT ] "}" ] ;
Play       = "play" Ref { BlockMod } ;
BlockMod   = "delay" DURATION | "repeat" INT | "alternate" ;

Value      = NUMBER | PERCENT | DURATION | ANGLE | COLOR | STRING | BOOL | Vec2 | Ref ;
Vec2       = "(" VecComp "," VecComp ")" | DIM ;
VecComp    = NUMBER | IDENT ;          (* IDENT : paramètre Number, dans un composant *)
Ref        = IDENT { "." IDENT } ;

TYPE       = "Number" | "Color" | "Duration" | "Vec2" | "String" | "Style" ;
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
| Nom en double (couleur, style, asset, composant, paramètre, id dans un même conteneur) ; même nom pour un asset et un composant | E |
| Référence introuvable (couleur, style, asset, composant, paramètre, cible) | E |
| Cycle d'héritage de styles | E |
| Propriété inconnue pour la sorte d'élément, propriété obligatoire absente, type incorrect | E |
| `size` ≤ 0, `fps` hors 1..120, `opacity` hors [0, 1], `stroke_width` < 0 | E |
| `d` de path invalide (commande hors `M L C Z`) | E |
| `line` sans `stroke` | W |
| *(après M1)* Fichier d'asset introuvable ou extension qui ne correspond pas au type | E |
| *(après M1)* Élément SVG hors sous-ensemble supporté (ignoré) | W |
| *(après M1)* `fill` / `stroke` sur un `use` d'image | E |
| *(après M1)* Argument inconnu, en double, de type incompatible ; paramètre obligatoire absent | E |
| *(après M1)* Paramètre utilisé avec un mauvais type dans le corps (`opacity: taille` avec `taille: Vec2`) | E |
| *(après M1)* Composant qui s'instancie lui-même, directement ou non | E |
| *(après M1)* Timeline de composant qui cible un élément hors du composant ; scène qui cible un élément interne d'une instance | E |
| *(après M1)* `play` sur autre chose qu'une instance de composant ; instance jouée deux fois | E |
| *(après M1)* Transition : source = cible, effet avec paramètre obligatoire | E |
| Paramètre d'effet inconnu, manquant ou mal typé | E |
| `draw` sur un élément sans `stroke`, sur un `group`, une image ou une instance | E |
| Modificateur répété ; easing sur `sequence` / `parallel` / `play` | E |
| `repeat` < 1 ; `alternate` sans `repeat` | E ; W |
| Deux comportements animant la même propriété du même élément sur des intervalles qui se chevauchent | E |
| Timeline plus longue que `duration` (fin coupée) | W |
| Style, couleur, asset ou composant déclaré mais jamais utilisé | W |

## Exemples

- [`examples/coche.motion`](../examples/coche.motion) — coche animée (draw, pulse, palette, style)
- [`examples/logo-formes.motion`](../examples/logo-formes.motion) — logo construit en groupe de formes
- [`examples/stagger.motion`](../examples/stagger.motion) — apparition en cascade, repeat / alternate, bounce, shake

## Hors MVP

Classes en rouge sur le diagramme, absentes de la syntaxe : `keyframes` (KeyframeAnimation, Keyframe, AnimProperty) et `override` (SvgOverride).
