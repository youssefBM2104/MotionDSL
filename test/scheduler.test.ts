import { describe, expect, it } from 'vitest';
import {
    type Interval, type TimeMods, type TimeNode,
    playDuration, schedule, toFrame, toFrames, totalDuration
} from '../src/compiler/scheduler.js';

const NO_MODS: TimeMods = { delay: 0, repeat: 1, alternate: false };

const leaf = (id: string, duration: number, mods: Partial<TimeMods> = {}): TimeNode =>
    ({ kind: 'leaf', id, duration, ...NO_MODS, ...mods });
const sequence = (children: TimeNode[], mods: Partial<TimeMods> = {}): TimeNode =>
    ({ kind: 'sequence', children, ...NO_MODS, ...mods });
const parallel = (children: TimeNode[], stagger = 0, mods: Partial<TimeMods> = {}): TimeNode =>
    ({ kind: 'parallel', stagger, children, ...NO_MODS, ...mods });

/** Intervalles sous la forme compacte `id start→end` (suivi de ` ↺` si inversé). */
const compact = (intervals: Interval[]): string[] =>
    intervals.map(iv => `${iv.id} ${iv.start}→${iv.end}${iv.reversed ? ' ↺' : ''}`);

describe('durées', () => {
    it('feuille : sa durée', () => {
        expect(totalDuration(leaf('a', 300))).toBe(300);
    });

    it('séquence : somme des durées totales des enfants', () => {
        expect(totalDuration(sequence([leaf('a', 300), leaf('b', 200, { delay: 100 })]))).toBe(600);
    });

    it('parallèle : fin la plus tardive, stagger compris', () => {
        const node = parallel([leaf('a', 1000), leaf('b', 1000), leaf('c', 100)], 200);
        expect(totalDuration(node)).toBe(1200);
    });

    it('delay + une lecture × repeat', () => {
        const node = sequence([leaf('a', 100), leaf('b', 200)], { delay: 50, repeat: 3 });
        expect(playDuration(node)).toBe(300);
        expect(totalDuration(node)).toBe(950);
    });

    it('bloc vide : durée nulle', () => {
        expect(totalDuration(sequence([]))).toBe(0);
        expect(totalDuration(parallel([], 100))).toBe(0);
    });
});

describe('exemple du sujet (30 fps)', () => {
    it('seq[ fade_in logo 500, parallel(stagger 200)[ a, b, c 1000 ] ]', () => {
        const tree = sequence([
            leaf('logo', 500),
            parallel([leaf('a', 1000), leaf('b', 1000), leaf('c', 1000)], 200)
        ]);
        expect(compact(toFrames(schedule(tree), 30))).toEqual([
            'logo 0→15',
            'a 15→45',
            'b 21→51',
            'c 27→57'
        ]);
    });
});

describe('examples/', () => {
    it('coche.motion', () => {
        // draw cercle 500ms, draw coche 400ms, pulse coche (300ms par défaut)
        const tree = sequence([leaf('draw cercle', 500), leaf('draw coche', 400), leaf('pulse coche', 300)]);
        expect(compact(schedule(tree))).toEqual([
            'draw cercle 0→500',
            'draw coche 500→900',
            'pulse coche 900→1200'
        ]);
    });

    it('logo-formes.motion', () => {
        const tree = sequence([
            leaf('scale_in logo', 400),
            parallel([leaf('rotate logo.barre', 600), leaf('draw soulignement', 600)]),
            leaf('move_to logo', 500)
        ]);
        expect(compact(schedule(tree))).toEqual([
            'scale_in logo 0→400',
            'rotate logo.barre 400→1000',
            'draw soulignement 400→1000',
            'move_to logo 1000→1500'
        ]);
    });

    it('stagger.motion', () => {
        const tree = sequence([
            parallel([leaf('scale_in a', 400), leaf('scale_in b', 400), leaf('scale_in c', 400)], 150),
            parallel([
                leaf('bounce a', 600),
                leaf('shake b', 400),
                leaf('pulse c', 300, { repeat: 3, alternate: true })
            ]),
            sequence([leaf('fade_out a', 300), leaf('fade_out b', 300), leaf('fade_out c', 300)], { delay: 200 })
        ]);
        expect(compact(schedule(tree))).toEqual([
            'scale_in a 0→400',
            'scale_in b 150→550',
            'scale_in c 300→700',
            'bounce a 700→1300',
            'shake b 700→1100',
            'pulse c 700→1000',
            'pulse c 1000→1300 ↺',
            'pulse c 1300→1600',
            'fade_out a 1800→2100',
            'fade_out b 2100→2400',
            'fade_out c 2400→2700'
        ]);
        expect(totalDuration(tree)).toBe(2700);
    });
});

describe('repeat et alternate', () => {
    it('repeat 3 sur une séquence rejoue 3 fois ses enfants', () => {
        const tree = sequence([leaf('a', 100), leaf('b', 200)], { repeat: 3 });
        expect(compact(schedule(tree))).toEqual([
            'a 0→100', 'b 100→300',
            'a 300→400', 'b 400→600',
            'a 600→700', 'b 700→900'
        ]);
    });

    it('le delay est joué une seule fois, avant la première lecture', () => {
        const tree = sequence([leaf('a', 100)], { delay: 50, repeat: 2 });
        expect(compact(schedule(tree))).toEqual(['a 50→150', 'a 150→250']);
    });

    it('alternate inverse une lecture sur deux et met les instants en miroir', () => {
        const tree = sequence([leaf('a', 100), leaf('b', 300)], { repeat: 3, alternate: true });
        expect(compact(schedule(tree))).toEqual([
            'a 0→100', 'b 100→400',
            'a 700→800 ↺', 'b 400→700 ↺',
            'a 800→900', 'b 900→1200'
        ]);
    });

    it('alternate imbriqués : deux inversions s\'annulent', () => {
        const tree = sequence([leaf('x', 100, { repeat: 2, alternate: true })], { repeat: 2, alternate: true });
        expect(compact(schedule(tree))).toEqual([
            'x 0→100', 'x 100→200 ↺',
            'x 300→400 ↺', 'x 200→300'
        ]);
    });

    it('alternate sans repeat ne change rien', () => {
        expect(compact(schedule(leaf('a', 100, { alternate: true })))).toEqual(['a 0→100']);
    });

    it('parallèle répété avec stagger', () => {
        const tree = parallel([leaf('a', 100), leaf('b', 100)], 50, { repeat: 2 });
        expect(compact(schedule(tree))).toEqual(['a 0→100', 'b 50→150', 'a 150→250', 'b 200→300']);
    });
});

describe('décalage et entrées invalides', () => {
    it('schedule accepte un instant de départ', () => {
        expect(compact(schedule(leaf('a', 100, { delay: 10 }), 1000))).toEqual(['a 1010→1110']);
    });

    it('refuse repeat < 1, un repeat non entier et les durées négatives', () => {
        expect(() => schedule(leaf('a', 100, { repeat: 0 }))).toThrow(RangeError);
        expect(() => schedule(leaf('a', 100, { repeat: 1.5 }))).toThrow(RangeError);
        expect(() => schedule(leaf('a', -1))).toThrow(RangeError);
        expect(() => schedule(leaf('a', 100, { delay: -5 }))).toThrow(RangeError);
        expect(() => schedule(parallel([leaf('a', 100)], -10))).toThrow(RangeError);
    });
});

describe('toFrame', () => {
    it('arrondit à la frame la plus proche', () => {
        expect(toFrame(0, 30)).toBe(0);
        expect(toFrame(500, 30)).toBe(15);
        expect(toFrame(1000, 24)).toBe(24);
        expect(toFrame(150, 24)).toBe(4); // 3,6 → 4
        expect(toFrame(20, 30)).toBe(1); // 0,6 → 1
    });
});
