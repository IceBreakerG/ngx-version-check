import * as fs from 'fs'
import * as os from 'os'
import * as path from 'path'

const {
  main,
  readLibraryVersion,
  isUnreleasedVersion,
  formatBuildDate,
  computeDateBasedVersion,
  resolveAppVersion,
  postBuild,
} = require('../src/build/post-build.js')

const NOW = new Date(2026, 10, 29) // 2026-11-29

function makeFixture({ libraryVersion, versionFromFile, bundleFileName = 'main-abc123.js' }: {
  libraryVersion: string
  versionFromFile: string
  bundleFileName?: string | null
}) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'post-build-'))
  const libPackageJson = path.join(dir, 'library-package.json')
  fs.writeFileSync(libPackageJson, JSON.stringify({ name: 'ngx-version-check', version: libraryVersion }))
  const basePath = path.join(dir, 'dist')
  fs.mkdirSync(basePath)
  fs.writeFileSync(
    path.join(basePath, 'version.json'),
    JSON.stringify({ version: versionFromFile, hash: '' })
  )
  if (bundleFileName) {
    fs.writeFileSync(
      path.join(basePath, bundleFileName),
      'const v = "{{POST_BUILD_ENTERS_VERSION_HERE}}";\nconst h = "{{POST_BUILD_ENTERS_HASH_HERE}}";\n'
    )
  }
  return { dir, libPackageJson, basePath }
}

describe('post-build', () => {
  let fixtures: string[] = []

  afterEach(() => {
    for (const dir of fixtures) {
      fs.rmSync(dir, { recursive: true, force: true })
    }
    fixtures = []
  })

  function track<T extends { dir: string }>(fixture: T): T {
    fixtures.push(fixture.dir)
    return fixture
  }

  describe('isUnreleasedVersion', () => {
    it('treats 0.0.0 as unreleased', () => {
      expect(isUnreleasedVersion('0.0.0')).toBe(true)
    })

    it('treats a real semver as released', () => {
      expect(isUnreleasedVersion('21.0.0')).toBe(false)
      expect(isUnreleasedVersion('1.2.3')).toBe(false)
    })

    it('treats missing or empty versions as unreleased', () => {
      expect(isUnreleasedVersion('')).toBe(true)
      expect(isUnreleasedVersion(undefined)).toBe(true)
    })
  })

  describe('formatBuildDate', () => {
    it('formats as YYYY.MM.DD', () => {
      expect(formatBuildDate(NOW)).toBe('2026.11.29')
    })

    it('zero-pads month and day', () => {
      expect(formatBuildDate(new Date(2026, 0, 5))).toBe('2026.01.05')
    })
  })

  describe('computeDateBasedVersion', () => {
    it('increments the same-day revision counter', () => {
      expect(computeDateBasedVersion('2026.11.29.1', NOW)).toBe('2026.11.29.2')
    })

    it('starts a revision counter when the same day has no revision yet', () => {
      expect(computeDateBasedVersion('2026.11.29', NOW)).toBe('2026.11.29.1')
    })

    it('uses the plain date when the version is from another day', () => {
      expect(computeDateBasedVersion('2026.11.28', NOW)).toBe('2026.11.29')
    })
  })

  describe('readLibraryVersion', () => {
    it('reads the version from the library package.json', async () => {
      const fixture = track(makeFixture({ libraryVersion: '21.0.0', versionFromFile: '0.0.0' }))
      await expect(readLibraryVersion(fixture.libPackageJson)).resolves.toBe('21.0.0')
    })

    it('falls back to 0.0.0 when the file is missing', async () => {
      await expect(readLibraryVersion('/does/not/exist.json')).resolves.toBe('0.0.0')
    })
  })

  describe('resolveAppVersion', () => {
    it('stamps the library package.json semver when released', async () => {
      const fixture = track(makeFixture({ libraryVersion: '21.0.0', versionFromFile: '2026.11.28' }))
      const version = await resolveAppVersion({
        packageJsonPath: fixture.libPackageJson,
        versionFromFile: '2026.11.28',
        now: NOW,
      })
      expect(version).toBe('21.0.0')
    })

    it('falls back to the date-based scheme when the library is unreleased', async () => {
      const fixture = track(makeFixture({ libraryVersion: '0.0.0', versionFromFile: '2026.11.29' }))
      const version = await resolveAppVersion({
        packageJsonPath: fixture.libPackageJson,
        versionFromFile: '2026.11.29',
        now: NOW,
      })
      expect(version).toBe('2026.11.29.1')
    })
  })

  describe('postBuild', () => {
    it('writes version.json with semver, hash and buildDate, and stamps the bundle', async () => {
      const fixture = track(makeFixture({ libraryVersion: '21.0.0', versionFromFile: '0.0.0' }))

      await postBuild({ basePath: fixture.basePath, packageJsonPath: fixture.libPackageJson, now: NOW })

      const written = JSON.parse(fs.readFileSync(path.join(fixture.basePath, 'version.json'), 'utf8'))
      expect(written).toEqual({ version: '21.0.0', hash: 'abc123', buildDate: '2026.11.29' })

      const bundle = fs.readFileSync(path.join(fixture.basePath, 'main-abc123.js'), 'utf8')
      expect(bundle).toContain('"21.0.0"')
      expect(bundle).toContain('"abc123"')
      expect(bundle).not.toContain('{{POST_BUILD_ENTERS_VERSION_HERE}}')
      expect(bundle).not.toContain('{{POST_BUILD_ENTERS_HASH_HERE}}')
    })

    it('falls back to the date-based scheme when the library is unreleased', async () => {
      const fixture = track(makeFixture({ libraryVersion: '0.0.0', versionFromFile: '2026.11.29' }))

      await postBuild({ basePath: fixture.basePath, packageJsonPath: fixture.libPackageJson, now: NOW })

      const written = JSON.parse(fs.readFileSync(path.join(fixture.basePath, 'version.json'), 'utf8'))
      expect(written.version).toBe('2026.11.29.1')
      expect(written.buildDate).toBe('2026.11.29')
      expect(written.hash).toBe('abc123')

      const bundle = fs.readFileSync(path.join(fixture.basePath, 'main-abc123.js'), 'utf8')
      expect(bundle).toContain('"2026.11.29.1"')
    })

    it('writes empty hash and still stamps the bundle when the bundle name has no hash', async () => {
      const fixture = track(makeFixture({ libraryVersion: '21.0.0', versionFromFile: '0.0.0', bundleFileName: 'main.js' }))

      await postBuild({ basePath: fixture.basePath, packageJsonPath: fixture.libPackageJson, now: NOW })

      const written = JSON.parse(fs.readFileSync(path.join(fixture.basePath, 'version.json'), 'utf8'))
      expect(written.hash).toBe('')
      const bundle = fs.readFileSync(path.join(fixture.basePath, 'main.js'), 'utf8')
      expect(bundle).not.toContain('{{POST_BUILD_ENTERS_HASH_HERE}}')
    })

    it('extracts the hash from the es2015 bundle when present', async () => {
      const fixture = track(makeFixture({ libraryVersion: '21.0.0', versionFromFile: '0.0.0', bundleFileName: 'main-es2015-def456.js' }))

      await postBuild({ basePath: fixture.basePath, packageJsonPath: fixture.libPackageJson, now: NOW })

      const written = JSON.parse(fs.readFileSync(path.join(fixture.basePath, 'version.json'), 'utf8'))
      expect(written.hash).toBe('def456')
      const bundle = fs.readFileSync(path.join(fixture.basePath, 'main-es2015-def456.js'), 'utf8')
      expect(bundle).toContain('"def456"')
    })

    it('writes version.json and exits early when no bundle is found', async () => {
      const fixture = track(makeFixture({ libraryVersion: '21.0.0', versionFromFile: '0.0.0', bundleFileName: null }))

      await postBuild({ basePath: fixture.basePath, packageJsonPath: fixture.libPackageJson, now: NOW })

      const written = JSON.parse(fs.readFileSync(path.join(fixture.basePath, 'version.json'), 'utf8'))
      expect(written).toEqual({ version: '21.0.0', hash: '', buildDate: '2026.11.29' })
    })
  })

  describe('main', () => {
    it('runs postBuild against the given basePath', async () => {
      const fixture = track(makeFixture({ libraryVersion: '21.0.0', versionFromFile: '0.0.0' }))

      await main(fixture.basePath)

      const written = JSON.parse(fs.readFileSync(path.join(fixture.basePath, 'version.json'), 'utf8'))
      expect(written.hash).toBe('abc123')
      expect(written.buildDate).toMatch(/^\d{4}\.\d{2}\.\d{2}$/)
    })
  })
})
