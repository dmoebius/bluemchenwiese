// Package the production build for opening directly via file://, without a server.
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';

const text = file => readFileSync(`dist/${file}`, 'utf8');
const embed = (file, type) => `data:${type};base64,${readFileSync(`dist/${file}`).toString('base64')}`;
const samples = {};
for (const file of readdirSync('dist/piano')) {
  if (file.endsWith('.mp3')) samples[file.slice(0,-4)] = embed(`piano/${file}`, 'audio/mpeg');
}
const licenses = ['three', '@fontsource/nunito', '@fontsource/lilita-one']
  .map(pkg => `${pkg}\n${readFileSync(`node_modules/${pkg}/LICENSE`, 'utf8')}`);
licenses.push(text('piano/credits.txt'),text('door-credits.txt'),text('motor-credits.txt'));
const html = text('index.html')
  .replaceAll('./flower.svg', embed('flower.svg','image/svg+xml'))
  .replace(/<link rel="stylesheet"[^>]*href="([^"]+)"[^>]*>/, (_, file) => {
    const css = text(file).replace(/url\(\.\/([^)]*\.woff2?)\)/g, (_, font) =>
      `url(${embed(`assets/${font}`, `font/${font.split('.').pop()}`)})`);
    return `<style>${css}</style>`;
  })
  .replace(/<script type="module"[^>]*src="([^"]+)"><\/script>/, (_, file) =>
    `<script type="module">window.pianoSamples=${JSON.stringify(samples)};\n${text(file).replaceAll('</script', '<\\/script')}</script>`)
  .replace('</html>', () => `<!--\n${licenses.join('\n\n')}\n-->\n</html>`);
writeFileSync('dist/Blümchenwiese.html', html);
