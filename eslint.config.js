import {
  defineConfig,
<<<<<<< HEAD
  globalIgnores,
} = require('eslint/config');
=======
} from 'eslint/config';
>>>>>>> 7fca1ec (v7.8.0...v7.9.0)

import config from '@kellyselden/eslint-config';

export default defineConfig([
  config,

  globalIgnores([
    'files/',
  ]),
]);
