// All model and runtime URLs resolve beside the deployed student app, including project Pages paths.
const assets = new URL('./vendor/ocr/', import.meta.url);

function readPositions(tsv) {
  const words = [];
  let width = 0;
  let height = 0;
  let previous = null;
  for (const row of tsv.split('\n')) {
    const [level, page, block, paragraph, line, , left, top, wordWidth, wordHeight, , ...fields] = row.split('\t');
    if (level === '1') {
      width = Number(wordWidth);
      height = Number(wordHeight);
    } else if (level === '5' && width > 0 && height > 0) {
      const text = fields.join(' ').trim();
      if (!text) continue;
      const lineId = [page,block,paragraph,line].join('.');
      const x = Number(left);
      const h = Number(wordHeight);
      // The Korean model often emits touching syllables as separate TSV words.
      const adjacentHangul = /[가-힣]$/.test(previous?.text ?? '') && /^[가-힣]/.test(text);
      const join = previous && previous.lineId === lineId && /[가-힣]/.test(text+previous.text)
        && x-previous.right <= Math.min(h,previous.h)*(adjacentHangul ? 0.45 : 0.20);
      if (join) {
        words.at(-1).text += text;
      } else {
        words.push({text, x:x/width, y:(Number(top)+h/2)/height, h:h/height});
      }
      previous = {lineId,right:x+Number(wordWidth),h,text};
    }
  }
  return { words };
}

// One worker per tab. Tesseract mutates its recognition buffers, so jobs must run in order.
let queue = Promise.resolve();
let session;
let idleTimer;

function release() {
  const previous = session;
  session = undefined;
  clearTimeout(idleTimer);
  if (previous) previous.ready.then(worker => worker.terminate()).catch(() => {});
}

async function createReader(onError) {
  const [{ default: Tesseract }, features] = await Promise.all([
    import('./vendor/ocr/tesseract.esm.min.js'), import('./vendor/ocr/features.mjs'),
  ]);
  const core = await features.simd() ? 'tesseract-core-simd-lstm.js' : 'tesseract-core-lstm.js';
  const worker = await Tesseract.createWorker('kor+eng', Tesseract.OEM.LSTM_ONLY, {
    workerPath: new URL('worker.min.js', assets).href,
    corePath: new URL(core, assets).href,
    langPath: assets.href,
    workerBlobURL: false,
    cacheMethod: 'none',
    errorHandler: onError,
  });
  try {
    await worker.setParameters({ tessedit_pageseg_mode: Tesseract.PSM.SINGLE_BLOCK });
    return worker;
  } catch (error) {
    await worker.terminate();
    throw error;
  }
}

async function recognize(blob) {
  clearTimeout(idleTimer);
  if (!session) {
    const reader = {};
    reader.ready = createReader(error => reader.reject?.(error));
    session = reader;
  }
  const reader = session;
  let timeout;
  try {
    const failed = new Promise((_, reject) => {
      reader.reject = reject;
      timeout = setTimeout(() => reject(Error('Recognition timeout')), 60000);
    });
    const worker = await Promise.race([reader.ready, failed]);
    const job = worker.recognize(blob, {}, { tsv: true });
    const { data } = await Promise.race([job, failed]);
    return readPositions(data.tsv);
  } catch (error) {
    release();
    throw new Error('사진의 글자를 읽지 못했어요. 사진을 다시 읽거나 직접 입력해 주세요.', { cause: error });
  } finally {
    clearTimeout(timeout);
    reader.reject = null;
    if (session === reader) idleTimer = setTimeout(release, 45000);
  }
}

export async function readPhoto(blob) {
  if (!(blob instanceof Blob) || !blob.size) throw new Error('읽을 사진을 선택해 주세요.');
  const result = queue.then(() => recognize(blob));
  queue = result.catch(() => {});
  return result;
}
