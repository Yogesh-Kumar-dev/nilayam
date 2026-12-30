const { defineConfig } = require('eslint/config');
const expoConfig = require('eslint-config-expo/flat');

module.exports = defineConfig([
  expoConfig,
  { ignores: ['dist/*', 'drizzle/*'] },
  {
    // Copied components keep their own style, so updates stay easy to compare.
    files: ['src/shared/ui/reacticx/**'],
    rules: {
      'react-hooks/immutability': 'off',
      'react-hooks/set-state-in-effect': 'off',
      '@typescript-eslint/no-empty-object-type': 'off',
    },
  },
]);
