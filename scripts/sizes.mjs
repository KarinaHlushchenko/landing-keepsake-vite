// Рахує розмір CSS і зображень до/після оптимізації та вписує таблицю в README.md
import { build } from 'vite'
import { existsSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { extname, join, resolve } from 'node:path'
import { gzipSync } from 'node:zlib'

const kb = (bytes) => `${(bytes / 1024).toFixed(1)} KB`

function listFiles(dir, filter = () => true) {
  if (!existsSync(dir)) return []
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name)
    if (entry.isDirectory()) return listFiles(path, filter)
    return filter(path) ? [path] : []
  })
}

const size = (list) => list.reduce((total, file) => total + statSync(file).size, 0)
const gzip = (list) => list.reduce((total, file) => total + gzipSync(readFileSync(file)).length, 0)
const isCss = (file) => extname(file) === '.css'

const rawDir = resolve('dist-raw')
const distDir = resolve('dist')

console.log('1/2 Збираю версію без мініфікації...')
await build({
  logLevel: 'silent',
  build: { minify: false, cssMinify: false, outDir: rawDir, emptyOutDir: true },
})
console.log('2/2 Збираю звичайну (продакшн) версію...')
await build({ logLevel: 'silent', build: { outDir: distDir, emptyOutDir: true } })

const rawCss = listFiles(rawDir, isCss)
const minCss = listFiles(distDir, isCss)
rmSync(rawDir, { recursive: true, force: true })

const originals = listFiles('src/assets/images-src')
const generated = listFiles('src/assets/images')
const byExt = (ext) => generated.filter((file) => extname(file).toLowerCase() === ext)
const avif = byExt('.avif')
const webp = byExt('.webp')
const jpg = byExt('.jpg')

const sizesTable = [
  '| Ресурс | До оптимізації | Після оптимізації |',
  '| --- | --- | --- |',
  `| CSS (без стиснення) | ${kb(size(rawCss))} | ${kb(size(minCss))} (мініфікований) |`,
  `| CSS (gzip) | ${kb(gzip(rawCss))} | ${kb(gzip(minCss))} |`,
  `| Зображення: оригінали JPG (${originals.length} шт.) | ${kb(size(originals))} | — |`,
  `| Зображення: AVIF (${avif.length} шт., усі розміри) | — | ${kb(size(avif))} |`,
  `| Зображення: WebP (${webp.length} шт., усі розміри) | — | ${kb(size(webp))} |`,
  `| Зображення: JPG fallback (${jpg.length} шт., усі розміри) | — | ${kb(size(jpg))} |`,
].join('\n')

const browsers = readFileSync('.browserslistrc', 'utf8')
  .split(/\r?\n/)
  .map((line) => line.trim())
  .filter((line) => line && !line.startsWith('#'))
const browsersBlock = ['```', ...browsers, '```'].join('\n')

function fill(text, name, content) {
  const pattern = new RegExp(`(<!-- ${name}:start -->)[\\s\\S]*?(<!-- ${name}:end -->)`)
  return text.replace(pattern, `$1\n\n${content}\n\n$2`)
}

let readme = readFileSync('README.md', 'utf8')
readme = fill(readme, 'sizes', sizesTable)
readme = fill(readme, 'browsers', browsersBlock)
writeFileSync('README.md', readme)

console.log('\n' + sizesTable + '\n')
console.log('Готово: таблицю та список браузерів вписано в README.md')
