import { describe } from './helpers/mocha.js';
import { expect } from './helpers/chai.js';
import path from 'node:path';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import {
  emberInit as _emberInit,
  setUpBlueprintMocha,
} from 'ember-cli-update-test-helpers';
import klaw from 'klaw';

// `import.meta.dirname` needs Node 22.16, older than our engines floor
const __dirname = path.dirname(fileURLToPath(import.meta.url));

const fixturesDir = path.resolve(__dirname, 'fixtures');

async function readJson(filePath) {
  return JSON.parse(await readFile(filePath));
}

async function emberInit({
  args = [],
}) {
  return await _emberInit({
    args: [
      '-sn',
      ...args,
    ],
  });
}

async function walkDir(dir) {
  return await new Promise((resolve, reject) => {
    let items = [];
    klaw(dir)
      .on('data', item => {
        if (!item.stats.isDirectory()) {
          items.push(path.relative(dir, item.path));
        }
      })
      .on('end', () => resolve(items))
      .on('error', reject);
  });
}

async function assertExpectedFiles(cwd, ignoredFiles) {
  let actual = await walkDir(cwd);
  let expected = await walkDir(path.resolve(__dirname, '../files'));

  for (let ignoredFile of ignoredFiles.map(path.normalize)) {
    expect(expected).to.include(ignoredFile);

    expected.splice(expected.indexOf(ignoredFile), 1);
  }

  expect(actual).to.deep.equal(expected);
}

describe(function() {
  this.timeout(5e3);

  setUpBlueprintMocha.call(this);

  it('works', async function() {
    let cwd = await emberInit({
      args: [
        '-b',
        this.blueprintPath,
      ],
    });

    let {
      name,
      version,
    } = await readJson(path.resolve(__dirname, '../package.json'));

    expect((await readJson(path.join(cwd, 'package.json'))).devDependencies)
      .to.have.property(name, version);

    expect(path.join(cwd, 'README.md'))
      .to.not.be.a.path();

    expect(path.join(cwd, '.travis.yml'))
      .to.not.be.a.path();

    expect(path.join(cwd, 'appveyor.yml'))
      .to.not.be.a.path();

    expect(path.join(cwd, '.github'))
      .to.not.be.a.path();

    expect(path.join(cwd, 'renovate.json5'))
      .to.not.be.a.path();

    await assertExpectedFiles(cwd, [
      'README.md',
      '.travis.yml',
      'appveyor.yml',
      '.github/workflows/ci.yml',
      '.github/workflows/publish.yml',
      'renovate.json5',
    ]);
  });

  it('travis-ci', async function() {
    let cwd = await emberInit({
      args: [
        '-b',
        this.blueprintPath,
        '--travis-ci',
      ],
    });

    expect(path.join(cwd, 'README.md'))
      .to.not.be.a.path();

    expect(path.join(cwd, '.travis.yml'))
      .to.be.a.file()
      .and.equal(path.join(fixturesDir, 'default/.travis.yml'));

    expect(path.join(cwd, 'appveyor.yml'))
      .to.not.be.a.path();

    expect(path.join(cwd, '.github'))
      .to.not.be.a.path();

    await assertExpectedFiles(cwd, [
      'README.md',
      'appveyor.yml',
      '.github/workflows/ci.yml',
      '.github/workflows/publish.yml',
      'renovate.json5',
    ]);
  });

  it('appveyor', async function() {
    let cwd = await emberInit({
      args: [
        '-b',
        this.blueprintPath,
        '--appveyor',
      ],
    });

    expect(path.join(cwd, 'README.md'))
      .to.not.be.a.path();

    expect(path.join(cwd, '.travis.yml'))
      .to.not.be.a.path();

    expect(path.join(cwd, 'appveyor.yml'))
      .to.be.a.file();

    expect(path.join(cwd, '.github'))
      .to.not.be.a.path();

    await assertExpectedFiles(cwd, [
      'README.md',
      '.travis.yml',
      '.github/workflows/ci.yml',
      '.github/workflows/publish.yml',
      'renovate.json5',
    ]);
  });

  it('github-actions', async function() {
    let cwd = await emberInit({
      args: [
        '-b',
        this.blueprintPath,
        '--github-actions',
      ],
    });

    expect(path.join(cwd, 'README.md'))
      .to.not.be.a.path();

    expect(path.join(cwd, '.travis.yml'))
      .to.not.be.a.path();

    expect(path.join(cwd, 'appveyor.yml'))
      .to.not.be.a.path();

    expect(path.join(cwd, '.github/workflows/ci.yml'))
      .to.be.a.file()
      .and.equal(path.join(fixturesDir, 'default/ci.yml'));

    await assertExpectedFiles(cwd, [
      'README.md',
      '.travis.yml',
      'appveyor.yml',
      'renovate.json5',
    ]);
  });

  it('renovate', async function() {
    let cwd = await emberInit({
      args: [
        '-b',
        this.blueprintPath,
        '--renovate',
      ],
    });

    expect(path.join(cwd, 'renovate.json5'))
      .to.be.a.file();

    await assertExpectedFiles(cwd, [
      'README.md',
      '.travis.yml',
      'appveyor.yml',
      '.github/workflows/ci.yml',
      '.github/workflows/publish.yml',
    ]);
  });

  it('dependabot', async function() {
    let cwd = await emberInit({
      args: [
        '-b',
        this.blueprintPath,
        '--dependabot',
      ],
    });

    expect(path.join(cwd, 'renovate.json5'))
      .to.not.be.a.path();

    await assertExpectedFiles(cwd, [
      'README.md',
      '.travis.yml',
      'appveyor.yml',
      '.github/workflows/ci.yml',
      '.github/workflows/publish.yml',
      'renovate.json5',
    ]);
  });

  describe('repo-slug', function() {
    let repoSlug = 'foo/bar';

    // eslint-disable-next-line mocha/no-identical-title
    it('works', async function() {
      let cwd = await emberInit({
        args: [
          '-b',
          this.blueprintPath,
          `--repo-slug=${repoSlug}`,
        ],
      });

      expect(path.join(cwd, 'README.md'))
        .to.not.be.a.path();

      expect(path.join(cwd, '.travis.yml'))
        .to.not.be.a.path();

      expect(path.join(cwd, 'appveyor.yml'))
        .to.not.be.a.path();

      expect(path.join(cwd, '.github'))
        .to.not.be.a.path();
    });

    // eslint-disable-next-line mocha/no-identical-title
    it('travis-ci', async function() {
      let cwd = await emberInit({
        args: [
          '-b',
          this.blueprintPath,
          `--repo-slug=${repoSlug}`,
          '--travis-ci',
        ],
      });

      expect(path.join(cwd, 'README.md'))
        .to.be.a.file()
        .and.equal(path.resolve(__dirname, 'fixtures/repo-slug/travis-ci/README.md'));

      expect(path.join(cwd, '.travis.yml'))
        .to.be.a.file()
        .and.equal(path.join(fixturesDir, 'repo-slug/travis-ci/.travis.yml'));
    });

    // eslint-disable-next-line mocha/no-identical-title
    it('appveyor', async function() {
      let cwd = await emberInit({
        args: [
          '-b',
          this.blueprintPath,
          `--repo-slug=${repoSlug}`,
          '--appveyor=appveyor_test_key',
        ],
      });

      expect(path.join(cwd, 'README.md'))
        .to.be.a.file()
        .and.equal(path.resolve(__dirname, 'fixtures/repo-slug/appveyor/README.md'));
    });

    it('travis-ci + appveyor', async function() {
      let cwd = await emberInit({
        args: [
          '-b',
          this.blueprintPath,
          `--repo-slug=${repoSlug}`,
          '--travis-ci',
          '--appveyor=appveyor_test_key',
        ],
      });

      expect(path.join(cwd, 'README.md'))
        .to.be.a.file()
        .and.equal(path.resolve(__dirname, 'fixtures/repo-slug/travis-ci+appveyor/README.md'));
    });

    // eslint-disable-next-line mocha/no-identical-title
    it('github-actions', async function() {
      let cwd = await emberInit({
        args: [
          '-b',
          this.blueprintPath,
          `--repo-slug=${repoSlug}`,
          '--github-actions',
        ],
      });

      expect(path.join(cwd, 'README.md'))
        .to.not.be.a.path();
    });
  });
});
