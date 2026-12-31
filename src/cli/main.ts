import chalk from 'chalk';
import { Command } from 'commander';
import { NodeFileSystem } from 'langium/node';
import * as fs from 'node:fs/promises';
import { MotionDslLanguageMetaData } from '../language/generated/module.js';
import { createMotionServices } from '../language/motion-module.js';
import { extractDocument } from './util.js';

const packageContent = await fs.readFile(new URL('../../package.json', import.meta.url), 'utf-8');

/** Squelette : valide le fichier. La génération Lottie viendra avec la carte C-01. */
export async function generateAction(source: string): Promise<void> {
    const services = createMotionServices(NodeFileSystem).Motion;
    await extractDocument(source, services);
    console.error(chalk.yellow(`${source} est valide, mais la génération Lottie n'est pas encore implémentée (C-01).`));
    process.exitCode = 1;
}

export default function main(): void {
    const program = new Command();
    program.name('motion').version(JSON.parse(packageContent).version);

    const extensions = MotionDslLanguageMetaData.fileExtensions.join(', ');
    program
        .command('generate')
        .argument('<fichier>', `programme source (${extensions})`)
        .description('Compile un programme MotionDSL en animation Lottie.')
        .action(generateAction);

    program.parse(process.argv);
}
