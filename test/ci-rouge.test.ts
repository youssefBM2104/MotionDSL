// Test volontairement faux, pour vérifier que la CI bloque. NE PAS FUSIONNER.
import { expect, it } from 'vitest';

it('échoue exprès', () => {
    expect(1).toBe(2);
});
