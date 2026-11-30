#!/usr/bin/env node
'use strict'

/**
 * Author: Henrik Peinar
 * https://blog.nodeswat.com/automagic-reload-for-clients-after-deploy-with-angular-4-8440c9fdd96c
 *
 * Modified and Adapted By: Eric Garrison
 * Updated for the Angular Version Check Library on 3/24/2022
 *
 * Post-build script for ngx-version-check. After the application build it:
 *   1. Writes version.json (date-based version + build hash) into the dist output folder.
 *   2. Replaces the {{POST_BUILD_ENTERS_HASH_HERE}} and {{POST_BUILD_ENTERS_VERSION_HERE}}
 *      placeholders in the main bundle so the service knows the current build.
 */

const path = require('path')
const fs = require('fs').promises

console.log('Starting post build [ngx-version-check]\n')

const project = process.argv[2]

if (!project) {
  console.log('Project name parameter is undefined. Using the /dist folder')
}

const outputDirectory = project ? `../../../../dist/${project}/browser/` : `../../../../dist/`
const basePath = path.join(__dirname, outputDirectory)

console.log(`Project: ${project || '(none)'}`)
console.log(`Base Path: ${basePath}`)

// RegExp to find main.js and main-es2015.js, even if it doesn't include a hash in its name (dev build)
const mainBundleRegexp = /^main(?:-([a-zA-Z0-9]+))?\.js$/
const main2015BundleRegexp = /^main-es2015(?:-([a-zA-Z0-9]+))?\.js$/

/**
 * Reads the version from the existing version.json in the dist folder.
 * Falls back to 0.0.0 when the file is missing or unreadable.
 */
async function readVersionFromFile(basePath) {
  try {
    const raw = await fs.readFile(path.join(basePath, 'version.json'), 'utf8')
    const parsed = JSON.parse(raw)
    return typeof parsed.version === 'string' ? parsed.version : '0.0.0'
  } catch {
    return '0.0.0'
  }
}

/**
 * Computes the date-based application version from the version in the dist version.json.
 * Courtesy of AwesomeInPerson
 * https://www.reddit.com/r/Angular2/comments/d2dim4/i_just_published_my_first_angular_8_library/ezuf9g5
 */
function computeAppVersion(versionFromFile) {
  const now = new Date()
  const year = String(now.getFullYear())
  const month = String(now.getMonth() + 1).padStart(2, '0')
  const day = String(now.getDate()).padStart(2, '0')

  // Check if this is a new version from the same day
  const versionParts = versionFromFile.split('.')
  let revision = ''

  if (versionParts.length > 3) {
    revision = `.${parseInt(versionParts[3], 10) + 1}`
  }

  let appVersion = `${year}.${month}.${day}${revision}`

  if (versionFromFile === appVersion) {
    appVersion = appVersion.concat('.1')
  }

  return appVersion
}

/** Extracts the build hash from a bundle filename, if one is present. */
function extractHash(bundleFile, regexp) {
  const match = bundleFile.match(regexp)
  if (match && match.length > 1 && match[1]) {
    return match[1]
  }
  return ''
}

async function main() {
  console.log('\nRunning post-build tasks [ngx-version-check]')

  const versionFromFile = await readVersionFromFile(basePath)
  const appVersion = computeAppVersion(versionFromFile)

  const files = await fs.readdir(basePath)

  // The main bundle must not match the main-es2015 bundle
  const mainBundleFile = files.find(
    f => mainBundleRegexp.test(f) && !main2015BundleRegexp.test(f)
  )
  const main2015BundleFile = files.find(f => main2015BundleRegexp.test(f))

  let mainHash = ''

  if (mainBundleFile) {
    console.log('Main Bundle: ', mainBundleFile)
    mainHash = extractHash(mainBundleFile, mainBundleRegexp)
  }

  if (main2015BundleFile) {
    console.log('Main 2015 Bundle: ', main2015BundleFile)
    mainHash = extractHash(main2015BundleFile, main2015BundleRegexp) || mainHash
  }

  const versionFilePath = path.join(basePath, 'version.json')

  console.log(`Writing version and hash to ${versionFilePath}`)

  await fs.writeFile(versionFilePath, JSON.stringify({ version: appVersion, hash: mainHash }, null, 2))

  if (!mainBundleFile && !main2015BundleFile) {
    console.log('Main bundle not found, exiting...')
    return
  }

  // Write the hash and version to the main bundle file(s) so the code knows the current hash and version
  for (const bundleFile of [mainBundleFile, main2015BundleFile].filter(Boolean)) {
    console.log(`Replacing hash in the ${bundleFile}`)

    const bundlePath = path.join(basePath, bundleFile)
    const bundleData = await fs.readFile(bundlePath, 'utf8')

    console.log(`Application Version: ${appVersion}`)
    console.log(`Application Hash: ${mainHash}`)

    const replacedFile = bundleData
      .replace(/{{POST_BUILD_ENTERS_HASH_HERE}}/g, mainHash)
      .replace(/{{POST_BUILD_ENTERS_VERSION_HERE}}/g, appVersion)

    await fs.writeFile(bundlePath, replacedFile)
  }

  console.log('End post build [ngx-version-check]\n')
}

main().catch(err => {
  console.error('Error with post build:', err)
  process.exitCode = 1
})
