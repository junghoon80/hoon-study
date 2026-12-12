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

export async function readPhoto(blob) {
  if (!(blob instanceof Blob) || !blob.size) throw new Error('읽을 사진을 선택해 주세요.');
  let worker;
  try {
    const {default: Tesseract} = await import('./vendor/ocr/tesseract.esm.min.js');
    // The v7 worker reports some initialization failures via errorHandler.
    let rejectWorker;
    const failed = new Promise((_, reject) => { rejectWorker = reject; });
    worker = await Promise.race([failed, Tesseract.createWorker('kor+eng', Tesseract.OEM.LSTM_ONLY, {
      workerPath: new URL('worker.min.js', assets).href,
      corePath: new URL('tesseract-core-lstm.js', assets).href,
      langPath: assets.href,
      workerBlobURL: false,
      cacheMethod: 'none',
      errorHandler: rejectWorker,
    })]);
    await worker.setParameters({ tessedit_pageseg_mode: Tesseract.PSM.SINGLE_BLOCK });
    const {data} = await Promise.race([failed, worker.recognize(blob, {}, { tsv: true })]);
    return readPositions(data.tsv);
  } catch (error) {
    throw new Error('사진의 글자를 읽지 못했어요. 인터넷 연결을 확인하고 사진을 다시 선택하거나 직접 입력해 주세요.', { cause: error });
  } finally {
    await worker?.terminate();
  }
}
