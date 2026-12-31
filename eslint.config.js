import js from '@eslint/js';
import { defineConfig, globalIgnores } from 'eslint/config';
import tseslint from 'typescript-eslint';

export default defineConfig(
    globalIgnores(['out/', 'syntaxes/', 'src/language/generated/']),
    js.configs.recommended,
    tseslint.configs.recommended,
    {
        files: ['**/*.{js,mjs}'],
        languageOptions: { globals: { console: 'readonly', process: 'readonly' } }
    }
);
