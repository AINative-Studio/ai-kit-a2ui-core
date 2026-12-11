#!/usr/bin/env node
// Verifies every path declared in package.json's "exports" map exists in
// the npm tarball that `npm pack` would publish. Guards against publishing
// a package whose exports map promises entry points the build didn't emit
// (core#71 - "Core package missing transport and types builds").
import { execSync } from 'node:child_process'
import { existsSync, mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

const pkg = JSON.parse(execSync('npm pkg get name version exports').toString())
const exportsMap = pkg.exports ?? {}

const conditionPaths = new Set()
function collectPaths(node) {
  if (typeof node === 'string') {
    conditionPaths.add(node)
    return
  }
  if (node && typeof node === 'object') {
    for (const value of Object.values(node)) collectPaths(value)
  }
}
collectPaths(exportsMap)

if (conditionPaths.size === 0) {
  console.error('No paths found in package.json "exports" map - nothing to verify.')
  process.exit(1)
}

const tmpDir = mkdtempSync(join(tmpdir(), 'verify-exports-'))
try {
  const tarballName = execSync('npm pack --silent --pack-destination ' + JSON.stringify(tmpDir))
    .toString()
    .trim()
  execSync('tar xzf ' + JSON.stringify(join(tmpDir, tarballName)) + ' -C ' + JSON.stringify(tmpDir))

  const missing = [...conditionPaths].filter(
    (relPath) => !existsSync(join(tmpDir, 'package', relPath))
  )

  if (missing.length > 0) {
    console.error(`Tarball for ${pkg.name}@${pkg.version} is missing exports paths:`)
    for (const path of missing) console.error(`  - ${path}`)
    process.exit(1)
  }

  console.log(
    `OK: all ${conditionPaths.size} exports paths present in ${pkg.name}@${pkg.version} tarball.`
  )
} finally {
  rmSync(tmpDir, { recursive: true, force: true })
}
