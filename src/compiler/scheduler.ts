// Calcul du temps : arbre de la timeline → intervalles absolus (carte F-06).
//
// Module pur : il ne connaît ni Langium ni Lottie. L'AST est traduit en TimeNode
// ailleurs (toTimeTree), et les intervalles produits ici servent à poser les
// keyframes. Toutes les durées sont en millisecondes.
//
// Les types suivent le bloc 6 « Composition temporelle » du modèle de domaine,
// réduit à ce qui compte pour le temps (ni easing, ni cible, ni paramètres).

/** Attributs de la classe abstraite TimeNode du modèle, communs à tous les nœuds. */
export type TimeMods = {
    /** Attente avant le démarrage, en ms, jouée une seule fois (pas répétée). */
    delay: number;
    /** Nombre de lectures (≥ 1). */
    repeat: number;
    /** Avec repeat, une lecture sur deux est jouée à l'envers. */
    alternate: boolean;
};

/** Nœud de l'arbre temporel (TimeNode du modèle). */
export type TimeNode =
    /**
     * Feuille : un Behavior (effet, transition) ou, plus tard, un Play.
     * `id` la relie à l'objet d'origine (unique, choisi par l'appelant).
     */
    | ({ kind: 'leaf'; id: string; duration: number } & TimeMods)
    /** Sequence : chaque enfant démarre à la fin du précédent. */
    | ({ kind: 'sequence'; children: TimeNode[] } & TimeMods)
    /** Parallel : l'enfant i démarre à i × stagger. */
    | ({ kind: 'parallel'; stagger: number; children: TimeNode[] } & TimeMods);

/** Plage de temps d'une lecture d'un effet. */
export type Interval = {
    /** Identifiant de la feuille (effet) concernée. */
    id: string;
    /** Début absolu. */
    start: number;
    /** Fin absolue. */
    end: number;
    /** Vrai si l'effet est joué à l'envers (répétition impaire d'un alternate). */
    reversed: boolean;
};

/** Durée d'une seule lecture du nœud, sans delay ni repeat. */
export function playDuration(node: TimeNode): number {
    switch (node.kind) {
        case 'leaf':
            return node.duration;
        case 'sequence':
            return node.children.reduce((sum, child) => sum + totalDuration(child), 0);
        case 'parallel':
            return node.children.reduce(
                (max, child, i) => Math.max(max, i * node.stagger + totalDuration(child)),
                0
            );
    }
}

/** Durée totale du nœud : `delay + une lecture × repeat`. */
export function totalDuration(node: TimeNode): number {
    checkMods(node);
    return node.delay + playDuration(node) * node.repeat;
}

/**
 * Liste à plat des intervalles de tous les effets, triée dans l'ordre de l'arbre
 * (puis des répétitions). Une feuille répétée apparaît une fois par lecture.
 */
export function schedule(root: TimeNode, start = 0): Interval[] {
    return scheduleNode(root).map(iv => ({ ...iv, start: iv.start + start, end: iv.end + start }));
}

/** Intervalles d'un nœud, relatifs au début du nœud (delay compris). */
function scheduleNode(node: TimeNode): Interval[] {
    checkMods(node);
    const one = playDuration(node);
    const play = schedulePlay(node);
    const result: Interval[] = [];
    for (let k = 0; k < node.repeat; k++) {
        const offset = node.delay + k * one;
        const mirrored = node.alternate && k % 2 === 1;
        for (const iv of play) {
            result.push(mirrored
                ? { id: iv.id, start: offset + one - iv.end, end: offset + one - iv.start, reversed: !iv.reversed }
                : { id: iv.id, start: offset + iv.start, end: offset + iv.end, reversed: iv.reversed });
        }
    }
    return result;
}

/** Intervalles d'une seule lecture du nœud, relatifs à son début (sans delay). */
function schedulePlay(node: TimeNode): Interval[] {
    switch (node.kind) {
        case 'leaf':
            return [{ id: node.id, start: 0, end: node.duration, reversed: false }];
        case 'sequence': {
            const result: Interval[] = [];
            let cursor = 0;
            for (const child of node.children) {
                result.push(...shift(scheduleNode(child), cursor));
                cursor += totalDuration(child);
            }
            return result;
        }
        case 'parallel':
            return node.children.flatMap((child, i) => shift(scheduleNode(child), i * node.stagger));
    }
}

function shift(intervals: Interval[], by: number): Interval[] {
    return intervals.map(iv => ({ ...iv, start: iv.start + by, end: iv.end + by }));
}

function checkMods(node: TimeNode): void {
    if (!Number.isInteger(node.repeat) || node.repeat < 1) {
        throw new RangeError(`repeat doit être un entier ≥ 1 (reçu ${node.repeat})`);
    }
    if (node.delay < 0) {
        throw new RangeError(`delay doit être ≥ 0 (reçu ${node.delay})`);
    }
    if (node.kind === 'leaf' && node.duration < 0) {
        throw new RangeError(`la durée de ${node.id} doit être ≥ 0 (reçu ${node.duration})`);
    }
    if (node.kind === 'parallel' && node.stagger < 0) {
        throw new RangeError(`stagger doit être ≥ 0 (reçu ${node.stagger})`);
    }
}

/** Convertit un instant en ms en numéro de frame (arrondi au plus proche). */
export function toFrame(ms: number, fps: number): number {
    return Math.round(ms * fps / 1000);
}

/** Convertit des intervalles en ms en intervalles en frames. */
export function toFrames(intervals: Interval[], fps: number): Interval[] {
    return intervals.map(iv => ({ ...iv, start: toFrame(iv.start, fps), end: toFrame(iv.end, fps) }));
}
