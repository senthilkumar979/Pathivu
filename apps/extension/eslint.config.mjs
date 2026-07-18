import rootConfig from '../../eslint.config.mjs';

export default [
  ...rootConfig,
  {
    ignores: ['dist/**', '**/*.test.ts', 'src/test/**'],
  },
];
