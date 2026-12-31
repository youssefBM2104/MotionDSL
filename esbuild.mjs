// Regroupe l'extension VS Code et le serveur de langage, chacun en un fichier CommonJS.
import * as esbuild from 'esbuild';

const ctx = await esbuild.context({
    entryPoints: ['src/extension/main.ts', 'src/language/main.ts'],
    outbase: 'src',
    outdir: 'out',
    bundle: true,
    target: 'ES2022',
    // L'hôte d'extensions de VS Code charge du CommonJS.
    format: 'cjs',
    outExtension: { '.js': '.cjs' },
    external: ['vscode'],
    platform: 'node',
    sourcemap: true
});

if (process.argv.includes('--watch')) {
    await ctx.watch();
} else {
    await ctx.rebuild();
    await ctx.dispose();
}
