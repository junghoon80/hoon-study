import { test } from 'node:test';
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { chromium } from 'playwright';
import { previewServer } from '../scripts/preview.mjs';

const prefix = '/hoon-study/';

test('프로젝트 경로에서 내려받은 한·영 OCR로 가상 성적표를 읽고 이미지를 전송하지 않는다', {timeout:90000}, async t=>{
  const requests=[];
  const server=previewServer(prefix);
  server.on('request',req=>{
    const url=new URL(req.url,'http://localhost');
    requests.push({method:req.method,path:url.pathname,query:url.search});
  });
  server.listen(0,'127.0.0.1');
  await once(server,'listening');
  t.after(()=>new Promise(resolve=>server.close(resolve)));
  const base='http://127.0.0.1:'+server.address().port+prefix;
  const browser=await chromium.launch();
  try {
    const context=await browser.newContext({serviceWorkers:'block'});
    const denied=[];
    await context.route('**/*',route=>{
      const request=route.request();
      if (request.url().startsWith(base) && request.method()==='GET') return route.continue();
      denied.push(request.method()+' '+request.url());
      return route.abort();
    });
    const page=await context.newPage();
    await page.goto(base);
    const start=Date.now();
    const result=await page.evaluate(async ()=>{
      const {readPhoto}=await import('./ocr.mjs');
      const {ocrLines,parseScores}=await import('./core.mjs');
      const file=await (await fetch('./samples/report.png')).blob();
      const {words}=await readPhoto(file).catch(error=>{ throw Error(String(error.cause||error)); });
      const lines=ocrLines(words);
      return {words,lines,scores:parseScores(lines).results};
    });
    t.diagnostic('브라우저 초기 OCR '+(Date.now()-start)+' ms, '+result.words.length+'개 조각');
    assert.deepEqual(result.scores.map(row=>[row.subject,row.score]),[['국어',90],['수학',82],['영어',88],['과학',74]],result.lines);
    assert.ok(result.words.every(w=>w.x>=0 && w.x<=1 && w.y>=0 && w.y<=1 && w.h>0 && w.h<=1),'위치 좌표 정규화');
    const extra=await page.evaluate(async ()=>{
      const {readPhoto}=await import('./ocr.mjs');
      const {ocrLines,lessonSuggestions,tutor}=await import('./core.mjs');
      const read=async name=>ocrLines((await readPhoto(await (await fetch('./samples/'+name+'.png')).blob())).words);
      const [lesson,problem]=await Promise.all([read('lesson'),read('problem')]);
      return {lesson,problem,suggestions:lessonSuggestions(lesson),solution:tutor(problem)};
    });
    assert.equal(extra.suggestions.page[0],'42',extra.lesson);
    assert.equal(extra.suggestions.total[0],'180',extra.lesson);
    assert.equal(extra.suggestions.book[0],'개념수학',extra.lesson);
    assert.equal(extra.suggestions.topic[0],'이차함수',extra.lesson);
    assert.match(extra.solution,/x = 4/,extra.problem);
    for (const model of ['kor','eng']) {
      const downloads=requests.filter(r=>r.path===prefix+'vendor/ocr/'+model+'.traineddata.gz');
      assert.equal(downloads.length,1,'같은 탭의 연속 작업에서 언어 파일은 한 번만 불러옵니다.');
    }
    assert.ok(extra.suggestions.homework.includes('p. 61~65'),extra.lesson);
    await page.locator('[data-act=exampleStart]:visible').first().click();
    await page.locator('[data-act=feedCapture]:visible').first().click();
    await page.locator('[data-act=recordKind][data-id=mistake]').click();
    await page.locator('[data-act=samplePhoto]').click();
    await page.waitForFunction(()=>document.querySelector('#form [name=raw]')?.value.includes('11'));
    await page.locator('#form .submit').click();
    await page.locator('#answer').filter({hasText:'x = 4'}).waitFor();
    assert.deepEqual(denied,[]);
    assert.ok(requests.every(r=>r.method==='GET' && (!r.query || (r.path===prefix && r.query==='?example=1')) && r.path.startsWith(prefix)),'사진을 실어 나르는 요청이 없습니다.');
    for (const model of ['kor','eng']) assert.ok(requests.some(r=>r.path===prefix+'vendor/ocr/'+model+'.traineddata.gz'));
  } finally {
    await browser.close();
  }
});
