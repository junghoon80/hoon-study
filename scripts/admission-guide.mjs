const maxPageBytes=1500000
const wantedKinds={university:'수시',high:'고입'}

function entities(text){
  return text.replace(/&(#x[\da-f]+|#\d+|amp|quot|apos|lt|gt|nbsp);/gi,(entity,key)=>{
    if(key[0]!=='#')return {amp:'&',quot:'"',apos:"'",lt:'<',gt:'>',nbsp:' '}[key.toLowerCase()]
    const code=key[1].toLowerCase()==='x'?parseInt(key.slice(2),16):Number(key.slice(1))
    return code>0&&code<=0x10ffff?String.fromCodePoint(code):''
  })
}
function labelText(markup){
  return entities(markup.replace(/<[^>]*>/g,' ')).replace(/\s+/g,' ').replace(/\s*작성일\s*[:：][\s\S]*$/,'').trim()
}
function absoluteLink(raw,base,allowedOrigins){
  try{
    const url=new URL(raw,base)
    if(url.protocol==='https:'&&!url.username&&!url.password&&allowedOrigins.has(url.origin))return url
  }catch{/* An unusable link is skipped. */}
  return null
}
async function readBoard(school,fetchImpl){
  let url=new URL(school.noticeUrl)
  const allowedOrigins=new Set([url.origin]),signal=AbortSignal.timeout(8000)
  if(url.protocol!=='https:'||url.username||url.password)throw Error('공식 공지 주소 확인 필요')
  for(let hop=0;hop<=2;hop++){
    const response=await fetchImpl(url.href,{signal,redirect:'manual',headers:{Accept:'text/html,application/xhtml+xml'}})
    if([301,302,303,307,308].includes(response.status)){
      const location=response.headers.get('location')
      await response.body?.cancel()
      const next=location&&absoluteLink(location,url,allowedOrigins)
      if(!next)throw Error('공식 공지 이동 확인 필요')
      url=next
      continue
    }
    const type=response.headers.get('content-type')||''
    if(!response.ok||!response.body||type&&!/text\/html|application\/xhtml\+xml/i.test(type)||Number(response.headers.get('content-length'))>maxPageBytes){
      await response.body?.cancel()
      throw Error('공식 공지 응답 확인 필요')
    }
    const parts=[]
    let bytes=0
    for await(const part of response.body){
      bytes+=part.length
      if(bytes>maxPageBytes)throw Error('공식 공지 용량 초과')
      parts.push(part)
    }
    const raw=Buffer.concat(parts)
    const charset=/charset\s*=\s*["']?([\w-]+)/i
    const encoding=type.match(charset)?.[1]||raw.toString('latin1',0,8192).match(charset)?.[1]||'utf-8'
    const html=new TextDecoder(encoding).decode(raw)
    if(!/<a\s/i.test(html)||/access denied|just a moment|서비스 접근이 제한|로봇이 아닙니다/i.test(html.match(/<title[^>]*>([^<]*)/i)?.[1]||''))throw Error('공식 게시판 판독 불가')
    return {html,base:url}
  }
  throw Error('공식 공지 이동 횟수 초과')
}
function articleUrl(href,school,base,allowedOrigins){
  if(!href||href.startsWith('#'))return null
  // Hana's board uses a form submission. Its official detail endpoint also accepts a direct GET.
  if(base.hostname==='www.hana.hs.kr'&&base.pathname==='/admission/noticeList.do'){
    const id=/^javascript:\s*moveDetail\(\s*(\d+)\s*\);?\s*$/i.exec(href)?.[1]
    if(id)href='/admission/noticeDetail.do?bbs_idx='+id
  }
  const url=absoluteLink(href,base,allowedOrigins)
  if(!url||url.href.split('#')[0]===base.href.split('#')[0])return null
  if(school.id==='ggsh'&&url.pathname.includes('/na/ntt/')&&!url.pathname.startsWith('/gs-h/'))return null
  return url.href
}
function matchesScope(school,title){
  const words=title.replace(/\s+/g,'')
  if(/대학원|편입|재외국민|외국인|추가모집|시행계획|설명회|합격자|경쟁률|모집결과|FAQ|질의응답|폐지|취소/.test(words))return false
  if(school.sharedNotice&&![school.name,...(school.aliases||[])].some(n=>words.includes(n.replace(/\s+/g,''))))return false
  if(school.type==='university')return words.includes('수시')&&!words.includes('정시')&&(/모집요[강항]/.test(words)||/신입학생?수시모집안내(?:$|[([]|첨부)/.test(words))
  return /신입생|신입학|입학전형|고입/.test(words)&&/요[강항]/.test(words)&&!/전형[1-3]단계|[1-3]단계전형/.test(words)
}
function titleYear(school,base,title){
  // The science school's official guide page labels each file with its year, without the word 학년도.
  if(school.id==='ggsh'&&base.origin==='https://www.goesw.kr'&&base.pathname==='/gs-h/cm/cntnts/cntntsView.do'&&base.searchParams.get('cntntsId')==='1057'){
    const fileYear=/^경기과학고(?:등학교)?[\s_]+(20\d{2})(?:학년도)?[\s_]*입학전형(?:요[강항])?\s*\.pdf$/i.exec(title)
    if(fileYear)return Number(fileYear[1])
  }
  if(!matchesScope(school,title))return null
  const years=new Set([...title.matchAll(/(?:^|[^0-9])((?:19|20)\d{2})\s*학년도/g)].map(m=>Number(m[1])))
  return years.size===1?[...years][0]:null
}
function findDocuments({html,base},school,years){
  const origins=new Set([base.origin,...school.guides.map(g=>new URL(g.url).origin)])
  const page=html.replace(/<!--[\s\S]*?-->|<(script|style)\b[^>]*>[\s\S]*?<\/\1\s*>/gi,'')
  const matches=new Map()
  const anchors=/<a\b((?:"[^"]*"|'[^']*'|[^'">])*)>([\s\S]*?)<\/a\s*>/gi
  for(const [,attributes,inner] of page.matchAll(anchors)){
    const links=attributes.match(/\shref\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>]+))/i)
    if(!links)continue
    const href=entities(links[1]??links[2]??links[3]).trim()
    const title=labelText(inner)
    if(!title||title.length>220)continue
    const foundYear=titleYear(school,base,title)
    if(!years.has(foundYear)||matches.has(foundYear))continue
    const url=articleUrl(href,school,base,origins)
    if(url)matches.set(foundYear,{year:foundYear,title,kind:wantedKinds[school.type],url,facts:[],checkedOn:null})
  }
  return matches
}
function samePosting(catalog,live){
  if(catalog.url===live.url)return true
  const a=new URL(catalog.url),b=new URL(live.url)
  if(a.origin!==b.origin)return false
  // List filters and page numbers can differ for the same board article.
  for(const key of ['bbsidx','BBS_NO','bbs_idx','nttSn']){
    if(a.pathname===b.pathname&&a.searchParams.has(key)&&a.searchParams.get(key)===b.searchParams.get(key))return true
  }
  return false
}

// Only catalog entries are accepted. This runs at publish time, outside the student's browser.
export async function scanOfficialBoard(school, years, fetchImpl = fetch) {
  const found = findDocuments(await readBoard(school, fetchImpl), school, new Set(years))
  return [...found.values()].map(document => {
    const known = school.guides.find(guide => guide.year === document.year && samePosting(guide, document))
    return { year: document.year, title: document.title, url: known?.url || document.url }
  })
}
