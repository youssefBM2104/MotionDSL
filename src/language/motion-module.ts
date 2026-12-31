import { type Module, inject } from 'langium';
import {
    createDefaultModule, createDefaultSharedModule, type DefaultSharedModuleContext,
    type LangiumServices, type LangiumSharedServices, type PartialLangiumServices
} from 'langium/lsp';
import { MotionDslGeneratedModule, MotionDslGeneratedSharedModule } from './generated/module.js';
import { MotionValidator, registerValidationChecks } from './motion-validator.js';

/** Services propres à MotionDSL, ajoutés à ceux de Langium. */
export type MotionAddedServices = {
    validation: {
        MotionValidator: MotionValidator
    }
}

export type MotionServices = LangiumServices & MotionAddedServices

/** Services Langium remplacés ou ajoutés (scoping, conversion des valeurs, validation). */
export const MotionModule: Module<MotionServices, PartialLangiumServices & MotionAddedServices> = {
    validation: {
        MotionValidator: () => new MotionValidator()
    }
};

/** Assemble les services. `context` contient la connexion LSP quand on tourne en serveur de langage. */
export function createMotionServices(context: DefaultSharedModuleContext): {
    shared: LangiumSharedServices,
    Motion: MotionServices
} {
    const shared = inject(
        createDefaultSharedModule(context),
        MotionDslGeneratedSharedModule
    );
    const Motion = inject(
        createDefaultModule({ shared }),
        MotionDslGeneratedModule,
        MotionModule
    );
    shared.ServiceRegistry.register(Motion);
    registerValidationChecks(Motion);
    if (!context.connection) {
        // Hors serveur de langage (CLI, tests), la configuration est initialisée tout de suite.
        shared.workspace.ConfigurationProvider.initialized({});
    }
    return { shared, Motion };
}
