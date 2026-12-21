import {readFileSync, writeFileSync} from 'node:fs'
import {build} from 'esbuild'

const result = await build({
  entryPoints: ['public/game.js'],
  bundle: true,
  format: 'iife',
  minify: true,
  write: false,
})

const data = (mime, path) =>
  'data:' + mime + ';base64,' + readFileSync('public/' + path).toString('base64')

const css = readFileSync('public/style.css', 'utf8')
  .replace('url(press.svg)', () => 'url(' + data('image/svg+xml', 'press.svg') + ')')
  .replace(
    /url\((fonts\/[^)]+)\)/g,
    (_, path) => 'url(' + data('font/woff2', path) + ')',
  )

const license = [
  'fonts/anton-LICENSE',
  'fonts/space-grotesk-LICENSE',
  'countries-LICENSE',
  'fonts/inter-LICENSE',
  'fonts/ibm-plex-mono-LICENSE',
]
  .map(file => readFileSync('public/' + file, 'utf8'))
  .join('\n')

const html = readFileSync('public/index.html', 'utf8')
  .replace(/<link rel="preload"[^>]+>\n?/g, '')
  .replace('mark.svg', data('image/svg+xml', 'mark.svg'))
  .replace('<link rel="stylesheet" href="style.css">', () => '<style>' + css + '</style>')
  .replace('<script type="module" src="game.js"></script>', () => '<script>' + result.outputFiles[0].text + '</script>')
  .replace(
    '</body>',
    () =>
      '<!-- Geo data adapted from world-countries (ODbL). QR Code Generator (c) 2009 Kazuhiko Arase (MIT).\n' +
      license.replaceAll('--', '—') +
      ' -->\n</body>',
  )

writeFileSync('VISE.html', html)
console.log('Built VISE.html (' + Math.round(html.length / 1024) + ' KB)')
