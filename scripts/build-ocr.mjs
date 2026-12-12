import { copyFile, mkdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

const modules = new URL('../node_modules/', import.meta.url);
const artifacts = {
  'features.mjs': 'wasm-feature-detect/dist/esm/index.js',
  'tesseract-core-simd-lstm.js': 'tesseract.js-core/tesseract-core-simd-lstm.js',
  'tesseract-core-simd-lstm.wasm': 'tesseract.js-core/tesseract-core-simd-lstm.wasm',
  'tesseract.esm.min.js': 'tesseract.js/dist/tesseract.esm.min.js',
  'worker.min.js': 'tesseract.js/dist/worker.min.js',
  'tesseract-core-lstm.js': 'tesseract.js-core/tesseract-core-lstm.js',
  'tesseract-core-lstm.wasm': 'tesseract.js-core/tesseract-core-lstm.wasm',
  'kor.traineddata.gz': '@tesseract.js-data/kor/4.0.0_best_int/kor.traineddata.gz',
  'eng.traineddata.gz': '@tesseract.js-data/eng/4.0.0_best_int/eng.traineddata.gz',
};
const notices = {
  'Tesseract.js': 'tesseract.js/LICENSE.md',
  'Tesseract.js bundled code': 'tesseract.js/dist/tesseract.min.js.LICENSE.txt',
  'Tesseract.js worker bundled code': 'tesseract.js/dist/worker.min.js.LICENSE.txt',
  'Tesseract.js Core': 'tesseract.js-core/LICENSE',
  'regenerator-runtime': 'regenerator-runtime/LICENSE',
  'wasm-feature-detect': 'wasm-feature-detect/LICENSE',
  'zlib.js': 'zlibjs/LICENSE',
  'bmp-js': 'bmp-js/LICENSE',
};

export async function buildOcr(outputRoot) {
  const target = join(outputRoot, 'vendor', 'ocr');
  await mkdir(target, {recursive:true});
  await Promise.all(Object.entries(artifacts).map(([name, source])=>
    copyFile(new URL(source, modules), join(target, name))));
  const licenses = [];
  for (const [name, source] of Object.entries(notices)) {
    licenses.push(name+'\n'+await readFile(new URL(source, modules),'utf8'));
  }
  for (const lang of ['kor','eng']) {
    const {name,version,license,repository} = JSON.parse(await readFile(new URL('@tesseract.js-data/'+lang+'/package.json',modules),'utf8'));
    licenses.push(name+' '+version+'\n'+license+' (package metadata)\n'+repository.url+'\nTrained models: https://github.com/tesseract-ocr/tessdata_best/blob/main/LICENSE (Apache License 2.0, included above).');
  }
  await writeFile(join(target,'THIRD-PARTY-NOTICES.txt'),licenses.join('\n\n'));
}
