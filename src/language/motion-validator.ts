import type { ValidationChecks } from 'langium';
import type { MotionDslAstType } from './generated/ast.js';
import type { MotionServices } from './motion-module.js';

/** Enregistre les règles de validation (cartes V-xx). */
export function registerValidationChecks(services: MotionServices) {
    const registry = services.validation.ValidationRegistry;
    const validator = services.validation.MotionValidator;
    const checks: ValidationChecks<MotionDslAstType> = {};
    registry.register(checks, validator);
}

/** Une méthode par règle, voir le tableau « Validation » de docs/syntax.md. */
export class MotionValidator {
}
