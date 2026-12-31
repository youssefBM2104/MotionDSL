// Point d'entrée du serveur de langage, lancé par l'extension VS Code.
import { startLanguageServer } from 'langium/lsp';
import { NodeFileSystem } from 'langium/node';
import { createConnection, ProposedFeatures } from 'vscode-languageserver/node';
import { createMotionServices } from './motion-module.js';

const connection = createConnection(ProposedFeatures.all);
const { shared } = createMotionServices({ connection, ...NodeFileSystem });

startLanguageServer(shared);
