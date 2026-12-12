const { build } = require('esbuild');
const { copyFile } = require('node:fs/promises');

async function buildSite() {
  await build({ entryPoints: ['app.jsx'], bundle: true, minify: true, outfile: 'dist/app.js' });
  await Promise.all(['index.html', 'style.css'].map(file => copyFile(file, 'dist/' + file)));
}
buildSite().catch(error => { console.error(error); process.exitCode = 1; });
