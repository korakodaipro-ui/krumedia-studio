import firebaseRulesPlugin from '@firebase/eslint-plugin-security-rules';

export default [
  {
    ignores: ['dist/**/*', '.next/**/*', 'node_modules/**/*', 'korakodaipro-ui/**/*'],
  },
  firebaseRulesPlugin.configs['flat/recommended'],
];
