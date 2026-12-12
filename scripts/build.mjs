import { copyFile, mkdir, rm } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildOcr } from './build-ocr.mjs';

const source = fileURLToPath(new URL('../', import.meta.url));
const output = join(source, 'dist');

async function publishFiles(from, to, names) {
  await mkdir(to, { recursive: true });
  for (const name of names) await copyFile(join(from, name), join(to, name));
}

await rm(output, { recursive: true, force: true });
await publishFiles(join(source, 'student'), output, [
  'index.html', 'style.css', 'icon.svg', 'app.mjs', 'core.mjs', 'ui.mjs', 'calendar.mjs',
  'curriculum.mjs', 'admissions.mjs', 'planner.mjs', 'study-home.mjs', 'study-home.css',
  'study-example.mjs', 'study-tour.mjs', 'study-tour.css', 'device.mjs', 'ocr.mjs',
  'guide-snapshot.json', 'guide-snapshot.mjs',
]);
await publishFiles(join(source, 'student/samples'), join(output, 'samples'), [
  'report.png', 'lesson.png', 'problem.png',
]);
await publishFiles(join(source, 'classroom'), join(output, 'classroom'), [
  'index.html', 'app.mjs', 'views.mjs', 'model.mjs', 'storage.mjs', 'style.css',
]);
await publishFiles(join(source, 'pen'), join(output, 'pen'), [
  'index.html', 'pen.mjs', 'pen.css', 'math.mjs', 'recognition.mjs', 'notebook.mjs',
]);
await buildOcr(output);
console.log('학생 학습 공간, 펜슬 풀이 노트, 학원 상담 도구를 dist/에 준비했습니다.');
