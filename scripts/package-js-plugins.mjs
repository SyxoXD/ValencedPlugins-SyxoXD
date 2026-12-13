import { execFileSync } from 'node:child_process'
import { mkdtempSync, readdirSync, readFileSync, copyFileSync, mkdirSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join, resolve, sep } from 'node:path'

const root = process.cwd()
const pluginsRoot = join(root, 'plugins')
const distRoot = join(root, 'build', 'dist')
mkdirSync(distRoot, { recursive: true })

const folders = readdirSync(pluginsRoot, { withFileTypes: true })
  .filter(entry => entry.isDirectory())
  .map(entry => entry.name)

let packaged = 0
for (const folder of folders) {
  const pluginRoot = join(pluginsRoot, folder)
  const manifestPath = join(pluginRoot, 'manifest.json')
  try {
    const manifest = JSON.parse(readFileSync(manifestPath, 'utf8'))
    if (!manifest.dist?.script) continue
    if (manifest.dist.android) throw new Error(folder + ': native plugins require the Gradle packaging task.')

    const builtEntry = join(pluginRoot, 'build', 'js', 'index.js')
    if (!readFileSync(builtEntry).length) throw new Error(folder + ': build output is empty.')

    const archiveName = manifest.id + '@' + manifest.version + '.zip'
    const archivePath = join(distRoot, archiveName)
    const staging = mkdtempSync(join(tmpdir(), 'valenced-plugin-'))
    try {
      const destination = resolve(staging, manifest.dist.script)
      if (destination !== staging && !destination.startsWith(staging + sep)) {
        throw new Error(folder + ': dist.script must stay inside the plugin archive.')
      }
      mkdirSync(dirname(destination), { recursive: true })
      copyFileSync(manifestPath, join(staging, 'manifest.json'))
      copyFileSync(builtEntry, destination)
      execFileSync('zip', ['-q', '-r', archivePath, '.'], { cwd: staging })
    } finally {
      rmSync(staging, { recursive: true, force: true })
    }
    console.log('Packaged ' + archiveName)
    packaged++
  } catch (error) {
    console.error(error instanceof Error ? error.message : error)
    process.exitCode = 1
  }
}
if (!packaged && process.exitCode !== 1) {
  console.error('No JS-only Valenced plugins were packaged.')
  process.exitCode = 1
}
