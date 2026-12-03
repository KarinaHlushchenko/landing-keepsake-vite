// Генерує AVIF, WebP і JPEG у кількох розмірах з папки вихідних зображень.
// Запуск: npm run images
import { mkdir, readdir, stat } from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';

const SRC_DIR = 'src/assets/images-src';
const OUT_DIR = 'src/assets/images';

// Ширини для груп файлів (за початком назви). Усі інші - за замовчуванням
const presets = [
  { prefix: 'work-', widths: [400, 800] },
  { prefix: 'post-', widths: [150, 300] },
  { prefix: 'avatar', widths: [48, 96] }
];
const defaultWidths = [400, 800];

// Налаштування якості для кожного формату
const formats = {
  avif: (img) => img.avif({ quality: 50 }),
  webp: (img) => img.webp({ quality: 75 }),
  jpg: (img) => img.jpeg({ quality: 80, mozjpeg: true })
};

const kb = (bytes) => `${(bytes / 1024).toFixed(1)} KB`;

await mkdir(OUT_DIR, { recursive: true });

const files = (await readdir(SRC_DIR)).filter((file) => /\.(jpe?g|png)$/i.test(file));

if (files.length === 0) {
  console.log(`У папці ${SRC_DIR} немає зображень.`);
  process.exit(0);
}

for (const file of files) {
  const name = path.parse(file).name;
  const preset = presets.find((item) => name.startsWith(item.prefix));
  const widths = preset ? preset.widths : defaultWidths;

  for (const width of widths) {
    for (const [ext, encode] of Object.entries(formats)) {
      const target = path.join(OUT_DIR, `${name}-${width}.${ext}`);
      const image = sharp(path.join(SRC_DIR, file)).resize({ width, withoutEnlargement: true });
      await encode(image).toFile(target);
      const { size } = await stat(target);
      console.log(`${target}  ${kb(size)}`);
    }
  }
}

console.log(`\nГотово: оброблено файлів - ${files.length}`);
