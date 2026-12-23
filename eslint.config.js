import js from '@eslint/js';
import tseslint from 'typescript-eslint';
import hooks from 'eslint-plugin-react-hooks';
import a11y from 'eslint-plugin-jsx-a11y';
import globals from 'globals';

export default tseslint.config(
  { ignores: ['dist', 'node_modules', 'playwright-report', 'test-results'] },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  { files: ['src/**/*.{ts,tsx}'], plugins: { 'react-hooks': hooks }, rules: { 'react-hooks/rules-of-hooks': 'error', 'react-hooks/exhaustive-deps': 'error' } },
  { files: ['src/**/*.tsx'], ...a11y.flatConfigs.recommended },
  // Wide tables sit in a focusable region so they can be scrolled from the keyboard.
  { files: ['src/**/*.tsx'], rules: { 'jsx-a11y/no-noninteractive-tabindex': ['error', { roles: ['tabpanel', 'region'] }] } },
  // No silent dead buttons: Btn takes a reason instead of `disabled`, and shows it.
  { files: ['src/**/*.tsx'], rules: { 'no-restricted-syntax': ['error', { selector: "JSXOpeningElement:matches([name.name='button'], [name.property.name='button']) > JSXAttribute[name.name='disabled']", message: 'Use <Btn why="…"> from ui/bits, so the player sees why the button is off.' }] } },
  { languageOptions: { globals: { ...globals.browser, ...globals.node } }, rules: { 'no-eval': 'error', 'no-implied-eval': 'error', 'no-new-func': 'error', '@typescript-eslint/no-unused-vars': ['error', { argsIgnorePattern: '^_' }] } },
  { files: ['src/sw-template.js'], languageOptions: { globals: { ...globals.serviceworker, __FILES__: 'readonly' } } },
);
