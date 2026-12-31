import chalk from 'chalk';
import { URI, type LangiumCoreServices, type LangiumDocument } from 'langium';
import * as fs from 'node:fs';
import * as path from 'node:path';

/** Lit, parse et valide un fichier ; arrête le programme à la première erreur bloquante. */
export async function extractDocument(fileName: string, services: LangiumCoreServices): Promise<LangiumDocument> {
    const extensions = services.LanguageMetaData.fileExtensions;
    if (!extensions.includes(path.extname(fileName))) {
        console.error(chalk.red(`Extension attendue : ${extensions.join(', ')}.`));
        process.exit(1);
    }
    if (!fs.existsSync(fileName)) {
        console.error(chalk.red(`Fichier introuvable : ${fileName}`));
        process.exit(1);
    }

    const document = await services.shared.workspace.LangiumDocuments.getOrCreateDocument(URI.file(path.resolve(fileName)));
    await services.shared.workspace.DocumentBuilder.build([document], { validation: true });

    const errors = (document.diagnostics ?? []).filter(diagnostic => diagnostic.severity === 1);
    if (errors.length > 0) {
        for (const { range, message } of errors) {
            console.error(chalk.red(`${fileName}:${range.start.line + 1}:${range.start.character + 1} ${message}`));
        }
        process.exit(1);
    }
    return document;
}
