import {
  defineConfig,
  globalIgnores,
} from 'eslint/config';

import config from '@kellyselden/eslint-config';

export default defineConfig([
  config,

  globalIgnores([
    'files/',
  ]),
]);
