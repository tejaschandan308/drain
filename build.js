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
  .replace(
    /url\((fonts\/[^)]+)\)/g,
    (_, path) => 'url(' + data('font/woff2', path) + ')',
  )

const license = ['fonts/anybody-LICENSE', 'countries-LICENSE']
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
      '<!-- Geo data adapted from world-countries (ODbL).\n' +
      license.replaceAll('--', '—') +
      ' -->\n</body>',
  )

writeFileSync('VISE.html', html)
console.log('Built VISE.html (' + Math.round(html.length / 1024) + ' KB)')

// Link previews need an absolute image address. Vercel provides the domain.
const host = process.env.VERCEL_PROJECT_PRODUCTION_URL
if (host) {
  const page = readFileSync('public/index.html', 'utf8')
  writeFileSync('public/index.html', page.replace('content="og.png"', `content="https://${host}/og.png"`))
}
