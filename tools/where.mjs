// Turns the places in an alert email into lines of our own code: node tools/where.mjs index-Ab12.js:1:2345 ...
// Reads the maps of the live site, or of dist/ after building the version the email names.
import { existsSync, readFileSync } from 'node:fs'
import { SourceMap } from 'node:module'

const SITE = process.env.SITE || 'https://pos.samuelabhinav37.workers.dev'
for (const place of process.argv.slice(2)) {
  const [, file, line, col] = /^([\w.-]+):(\d+):(\d+)$/.exec(place) ?? []
  const path = `assets/${file}.map`
  try {
    const map = JSON.parse(existsSync(`dist/${path}`) ? readFileSync(`dist/${path}`, 'utf8') : await (await fetch(`${SITE}/${path}`)).text())
    const at = new SourceMap(map).findEntry(line - 1, col - 1)
    console.log(place, '=>', `${at.originalSource}:${at.originalLine + 1}:${at.originalColumn + 1}`)
  } catch { console.log(place, '=> no map; check out the version in the email and run npm run build') }
}
