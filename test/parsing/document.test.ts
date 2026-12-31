import { EmptyFileSystem } from 'langium';
import { parseHelper } from 'langium/test';
import { describe, expect, it } from 'vitest';
import type { Document } from '../../src/language/generated/ast.js';
import { createMotionServices } from '../../src/language/motion-module.js';

const parse = parseHelper<Document>(createMotionServices(EmptyFileSystem).Motion);

async function errorCount(input: string): Promise<number> {
    const { parseResult } = await parse(input);
    return parseResult.lexerErrors.length + parseResult.parserErrors.length;
}

describe('Document', () => {
    it('lit le nom de l\'animation', async () => {
        const document = await parse('animation "Coche"');

        expect(document.parseResult.parserErrors).toEqual([]);
        expect(document.parseResult.value.name).toBe('Coche');
    });

    it('ignore les commentaires et les retours à la ligne', async () => {
        expect(await errorCount('// titre\nanimation /* nom */\n"x"')).toBe(0);
    });

    it('refuse un nom qui n\'est pas une chaîne', async () => {
        expect(await errorCount('animation 12')).toBeGreaterThan(0);
    });

    it('refuse un fichier sans nom d\'animation', async () => {
        expect(await errorCount('animation')).toBeGreaterThan(0);
    });
});
