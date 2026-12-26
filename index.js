'use strict';

const { readFile } = require('fs/promises');
const path = require('path');

module.exports = {
  async locals({
    repoSlug,
    travisCi,
    appveyor,
    renovate,
  }) {
    let {
      name,
      version,
    } = JSON.parse(await readFile(path.join(__dirname, 'package.json')));

    return {
      name,
      version,
      repoSlug,
      travisCi,
      appveyor,
      renovate,
    };
  },

  files() {
    let files = this._super.files.apply(this, arguments);

    function remove(file) {
      let i = files.indexOf(file);
      if (i !== -1) {
        files.splice(i, 1);
      }
    }

    let {
      repoSlug,
      travisCi,
      appveyor,
      githubActions,
      renovate,
    } = this.options;

    if (!travisCi) {
      remove('.travis.yml');
    }

    if (!appveyor) {
      remove('appveyor.yml');
    }

    if (!githubActions) {
      remove('.github/workflows/ci.yml');
      remove('.github/workflows/publish.yml');
    }

    let keepReadme;

    if (repoSlug && (travisCi || appveyor)) {
      keepReadme = true;
    }

    if (!keepReadme) {
      remove('README.md');
    }

    if (!renovate) {
      remove('renovate.json5');
    }

    return files;
  },
};
