import {sanitizeProfile} from './curriculum.mjs'
export const subjects=['국어','수학','영어','과학','사회','한국사','물리학','화학','생명과학','지구과학','정보','기타']
export const types=['학교 내신','학원 시험','모의고사','개인 연습']
export const reasons=['부호 실수','계산 실수','개념 혼동','시간 부족','조건을 놓침','잘 모르겠음']
export const blank=()=>({exams:[],goals:[],lessons:[],mistakes:[]})
export const iso=d=>new Date(d.getTime()-d.getTimezoneOffset()*60000).toISOString().slice(0,10)
export const today=()=>iso(new Date())
export const plus=(date,n)=>{const d=new Date(date+'T12:00:00');d.setDate(d.getDate()+n);return iso(d)}
export const id=()=>crypto.randomUUID()
export const compare=(a,b)=>a.type===b.type&&a.max===b.max&&a.unit===b.unit
export const line=(e,s)=>e?.rows.find(r=>r.subject===s)
export const fmt=n=>+(n.toFixed(2))
export function sequence(db,exam,subject){
  const position=db.exams.indexOf(exam)
  return db.exams.filter((other,index)=>compare(exam,other)&&(!subject||line(other,subject))&&
    (other.date<exam.date||other.date===exam.date&&index<=position)).sort((a,b)=>a.date.localeCompare(b.date))
}
export function check(ok,msg){if(!ok)throw Error(msg)}
export function validate(d){
  const seen=new Set(), byID=new Map()
  function str(v,len=80,optional=false){
    check(typeof v==='string'&&v.length<=len&&(optional||v.trim()),'빈 항목 또는 너무 긴 내용이 있어요. 입력을 확인해 주세요.')
    return v.trim()
  }
  function date(v){
    check(typeof v==='string'&&/^(19|20|21)\d\d-\d\d-\d\d$/.test(v)&&!isNaN(Date.parse(v))&&new Date(v).toISOString().startsWith(v),'날짜를 확인해 주세요.');return v
  }
  const num=(v,max=10000,whole=false)=>{
    check(Number.isFinite(v)&&v>=0&&v<=max&&Math.round(v*100)/100===v,'점수와 만점을 확인해 주세요. 소수 둘째 자리까지 가능해요.')
    check(!whole||Number.isInteger(v),'문제 수와 페이지는 정수로 입력해 주세요.');return v
  }
  const bool=v=>{check(typeof v==='boolean','완료 상태를 확인해 주세요.');return v}
  const list=(k,f)=>{
    check(Array.isArray(d[k])&&d[k].length<=5000,'파일 형식이나 기록 수를 확인해 주세요.')
    return d[k].map(x=>{
      const key=str(x.id,80)
      check(/^[a-zA-Z0-9_-]+$/.test(key)&&!seen.has(key),'중복된 기록 번호예요.');seen.add(key)
      return {id:key,...f(x)}
    })
  }
  const exams=list('exams',e=>{
    check(types.includes(e.type)&&['점','문제'].includes(e.unit),'시험 종류와 단위를 확인해 주세요.')
    const whole=e.unit==='문제', max=num(e.max,10000,whole)
    check(max>0&&Array.isArray(e.rows)&&e.rows.length>0&&e.rows.length<=50,'만점과 한 과목 이상의 점수를 입력해 주세요.')
    const used=new Set()
    const rows=e.rows.map(r=>{
      const subject=str(r.subject,24)
      check(!used.has(subject),subject+' 점수가 두 번 들어갔어요. 한 줄만 남겨 주세요.');used.add(subject)
      return {subject,score:num(r.score,max,whole),reason:str(r.reason??'',50,true),note:str(r.note??'',600,true)}
    })
    const exam={date:date(e.date),title:str(e.title),type:e.type,max,unit:e.unit,rows}
    byID.set(e.id,exam);return exam
  })
  const goals=list('goals',g=>{
    const a=byID.get(g.base),s=str(g.subject,24)
    check(line(a,s),'연결된 목표가 있어요. 목표를 먼저 변경하거나 삭제해 주세요.')
    const due=date(g.due)
    check(due>=a.date,'확인할 날짜를 처음 시험 날짜 이후로 정해 주세요.')
    if(g.result!==null){
      const b=byID.get(g.result)
      check(line(b,s)&&g.base!==g.result&&b.date>=a.date&&compare(a,b),'목표와 결과의 시험 종류, 과목, 만점, 단위, 날짜를 확인해 주세요.')
    }
    return {base:g.base,subject:s,due,result:g.result,target:num(g.target,a.max,a.unit==='문제'),title:str(g.title)}
  })
  const lessons=list('lessons',l=>{
    check(/^([01]\d|2[0-3]):[0-5]\d$/.test(l.time),'수업 시간을 확인해 주세요.')
    check(['예정','복습 필요','이해했어요','결석'].includes(l.state),'수업 상태를 확인해 주세요.')
    const page=num(l.page,10000,true),total=num(l.total,10000,true)
    check(!total||page<=total,'현재 진도가 전체 페이지를 넘었어요.')
    return {date:date(l.date),time:l.time,subject:str(l.subject,24),name:str(l.name,150),topic:str(l.topic,160,true),state:l.state,
      page,total,homework:str(l.homework,240,true),done:bool(l.done),book:str(l.book||'',90,true),external:str(l.external||'',400,true)}
  })
  const mistakes=list('mistakes',m=>{
    const photo=str(m.photo||'',3000000,true)
    check(!photo||/^data:image\/jpeg;base64,[\w+/=]+$/.test(photo),'사진 형식을 확인해 주세요.')
    return {date:date(m.date),subject:str(m.subject,24),text:str(m.text,3000,!photo?false:true),answer:str(m.answer,9000,true),source:str(m.source,100,true),photo,done:bool(m.done)}
  })
  const data={exams,goals,lessons,mistakes}
  if(d.profile!=null)data.profile=sanitizeProfile(d.profile)
  if(d.completedWeeks!=null){
    check(data.profile&&Array.isArray(d.completedWeeks)&&d.completedWeeks.length<=4,'주차별 학습 기록을 확인해 주세요.')
    const used=new Set()
    data.completedWeeks=d.completedWeeks.map(item=>{
      const week=item?.week
      check(Number.isInteger(week)&&week>=1&&week<=4&&!used.has(week),'주차가 중복되거나 범위를 벗어났어요.')
      used.add(week)
      return {week,date:date(item.date),title:str(item.title,160),activity:str(item.activity,1500),
        frequency:str(item.frequency,200),check:str(item.check,600)}
    }).sort((a,b)=>a.week-b.week)
    if(!data.completedWeeks.length)delete data.completedWeeks
  }
  return data
}

// All three snapshots are validated before comparison, with canonical field order.
// Never mutate the snapshots. A conflict leaves the editor and the server untouched.
export function mergeChanges(base,mine,latest){
  const same=(a,b)=>a===b||JSON.stringify(a)===JSON.stringify(b)
  const index=rows=>new Map(rows.map(x=>[x.id,x]))
  function conflict(message,record){
    const e=Error(message)
    e.conflict=true;e.record=record;throw e
  }
  const data={},baseExams=index(base.exams),remoteExams=index(latest.exams)
  if(!same(mine.profile,base.profile)&&!same(latest.profile,base.profile)&&!same(mine.profile,latest.profile))
    conflict('다른 기기에서도 학습 목표를 바꿨어요. 최신 목표를 확인해 주세요.')
  const profile=same(mine.profile,base.profile)?latest.profile:mine.profile
  if(profile)data.profile=profile
  const sharedNewProfile=same(mine.profile,latest.profile)&&!same(base.profile,mine.profile)
  if(!sharedNewProfile&&(
    !same(mine.completedWeeks,base.completedWeeks)&&!same(base.profile,latest.profile)||
    !same(latest.completedWeeks,base.completedWeeks)&&!same(base.profile,mine.profile))){
    conflict('다른 탭에서 계획이나 완료 기록을 변경했어요. 최신 계획을 확인해 주세요.')
  }
  const completed=[]
  for(let week=1;week<=4;week++){
    const entry=data=>data.completedWeeks?.find(item=>item.week===week)
    const before=sharedNewProfile?undefined:entry(base),local=entry(mine),remote=entry(latest)
    if(!same(before,local)&&!same(before,remote)&&!same(local,remote))
      conflict('같은 주차의 완료 기록이 바뀌었어요. 최신 계획을 확인해 주세요.')
    const result=same(before,local)?remote:local
    if(result)completed.push(result)
  }
  if(completed.length)data.completedWeeks=completed
  for(const k of ['exams','lessons','mistakes','goals']){
    const before=index(base[k]),requested=index(mine[k]),actual=index(latest[k]),out=new Map(actual)
    const remoteChanged=latest[k].filter(row=>!same(row,before.get(row.id)))
    for(const key of new Set([...before.keys(),...requested.keys()])){
      const a=before.get(key),b=requested.get(key),c=actual.get(key)
      if(same(a,b)||same(b,c))continue
      if(!same(a,c))conflict(c?'다른 기기에서 같은 기록을 수정했어요.':'다른 기기에서 이 기록을 이미 삭제했어요.',c)
      if(k==='goals'&&b){
        for(const ref of [b.base,b.result].filter(Boolean))
          if(!same(baseExams.get(ref),remoteExams.get(ref)))conflict('다른 기기에서 이 목표에 연결한 시험을 변경했어요.',remoteExams.get(ref))
      }
      if(b&&(k==='lessons'||k==='exams')){
        const duplicate=remoteChanged.find(r=>r.id!==key&&(k==='lessons'?
          (b.external&&b.external===r.external||b.date===r.date&&b.time===r.time&&b.name===r.name):
          b.date===r.date&&b.type===r.type&&b.title===r.title&&b.rows.some(x=>r.rows.some(y=>x.subject===y.subject))))
        if(duplicate)conflict('다른 기기에 같은 시험이나 수업으로 보이는 기록이 있어요. 중복 여부를 확인해 주세요.',duplicate)
      }
      if(b)out.set(key,b);else out.delete(key)
    }
    data[k]=[...out.values()]
  }
  try{return validate(data)}
  catch(err){conflict('다른 기기의 변경과 함께 저장할 수 없어요. '+err.message)}
}


export function ocrLines(words){
  const rows=[]
  for(const w of [...words].sort((a,b)=>a.y-b.y)){
    let row=rows.find(r=>Math.abs(r[0].y-w.y)<Math.max(.004,Math.min(r[0].h,w.h)*.64))
    if(!row){row=[];rows.push(row)}
    row.push(w)
  }
  return rows.map(r=>r.sort((a,b)=>a.x-b.x).map(w=>w.text).join('\t')).join('\n')
}
const lessonHeadings=[
  ['homework',/^(?:(?:오늘|이번)\s*)?(?:숙제|과제|예습|다음\s*(?:수업|시간)까지)(?:\s*[:：]\s*|\s+|$)/],
  ['page',/^(?:(?:오늘(?:의)?|이번|수업|교재|현재)\s*)*(?:진도|현재\s*(?:쪽수|페이지))(?:\s*[:：]\s*|\s+|(?=\d)|$)/],
  ['total',/^(?:전체|총)\s*(?:쪽수|페이지)?(?:\s*[:：]\s*|\s+|(?=\d)|$)/],
  ['topic',/^(?:(?:오늘|배운|학습|수업)\s*)?(?:단원(?:명)?|주제)(?:\s*[:：]\s*|\s+|$)/],
  ['book',/^(?:교재(?:명)?|책\s*제목)(?:\s*[:：]\s*|\s+|$)/]
]
function endPage(text){
  // Only an entire page number or ascending page range can set today's progress.
  const m=text.trim().match(/^(?:pp?\.?\s*)?(\d{1,5})\s*(?:쪽|페이지|p)?(?:\s*(?:[-~–—∼]|에서)\s*(?:p\.?\s*)?(\d{1,5})\s*(?:쪽|페이지|p)?)?(?:\s*까지)?$/i)
  if(!m)return ''
  const first=Number(m[1]),last=Number(m[2]||m[1])
  return first>0&&last>=first&&last<=10000?String(last):''
}
export function lessonSuggestions(text){
  const values={book:[],topic:[],homework:[],page:[],total:[],lines:[]}
  const add=(key,value)=>{
    if(value&&!values[key].includes(value)&&values[key].length<12)values[key].push(value)
  }
  const chunks=text.replace(/[！-～]/g,c=>String.fromCharCode(c.charCodeAt(0)-0xfee0)).replace(/\r/g,'\n').split(/\n|\s*[|｜]\s*|\s+(?=(?:교재명?|단원|숙제|과제|전체|오늘\s*진도)\s*:)/)
  let pending=''
  for(const chunk of chunks){
    const line=chunk.replace(/\s+/g,' ').trim()
    if(!line)continue
    if(/^(?:이름|성명|학번|학생\s*번호|전화\s*번호)\s*[:：]/.test(line)){pending='';continue}
    let field='',content=line
    for(const [key,pattern] of lessonHeadings){
      const match=line.match(pattern)
      if(match){field=key;content=line.slice(match[0].length).trim();break}
    }
    if(field&&!content){pending=field;continue}
    field=field||pending;pending=''
    if(field==='book'||field==='topic'||field==='homework'){
      // OCR sometimes confuses a printed "p." prefix with "0.". Offer both readings.
      const range = field === 'homework' && content.match(/^0\.\s+(\d{1,5}\s*[-~–∼]\s*\d{1,5})$/)
      if (range && endPage(range[1])) add('homework','p. '+range[1])
      const limit={book:90,topic:160,homework:240}[field]
      if(content.length<=limit&&!(field==='homework'&&/^(?:없음|없어요|없다|없습니다|x|[-–])\.?$/i.test(content)))add(field,content)
      continue
    }
    if(field==='total'){add('total',endPage(content));continue}
    if(field==='page'){
      const total=content.match(/[\s,(/]+(?:전체|총)\s*[:：]?\s*(\d{1,5})\s*(?:쪽|페이지)?\s*\)?$/)
      if(total){add('total',endPage(total[1]));content=content.slice(0,total.index)}
      for(const part of content.split(/[,;、]/))add('page',endPage(part))
      continue
    }
    if(/^(?:pp?\.)|(?:쪽|페이지)$/i.test(line)&&endPage(line))add('page',endPage(line))
    else if(!/^(?:이름|성명|학번|학생\s*번호|전화\s*번호)\s*[:：]/.test(line))add('lines',line.slice(0,160))
  }
  return values
}


const knownSubject=/^(?:(?:공통)?(?:국어|수학|영어)|통합과학|통합사회|과학|사회|역사|한국사|물리학?|화학|생명과학|지구과학|기하|미적분|확률과\s*통계|정보|도덕|기술가정|한문|일본어|중국어|문학|독서|윤리와\s*사상|세계사|경제|정치와\s*법|생활과\s*윤리)(?:\s*(?:[12]|I{1,2}))?$/
const subjectHeader=/^(?:과목명?|교과목명?|교과|영역|구분)$/
const scoreHeader=/^(?:원점수|점수)$/
const metadata=/총점|평균|합계|등급|석차|백분위|표준편차|성취도|학점|단위수|번호|순위|학번|학년|학기|점수|만점|학교|성명|수험|생년|이름|응시|이수|반$/
const validName=s=>/^[가-힣A-Za-z][가-힣A-Za-z0-9 ·]{0,23}$/.test(s)&&!metadata.test(s)&&!subjectHeader.test(s)
function readScore(s){
  const plain=s.match(/^([+-]?\d{1,5}(?:\.\d{1,3})?)\s*점?$/)
  if(plain)return {score:+plain[1],unit:'점'}
  const count=s.match(/^(\d{1,5})\s*(?:문제|문항|개)\s*중\s*(\d{1,5})\s*(?:개|문제|문항)?(?:\s*정답)?$/)
  if(count)return {score:+count[2],max:+count[1],unit:'문제'}
  const part=s.match(/^(\d{1,5}(?:\.\d{1,3})?)\s*(점|개)?\s*\/\s*(\d{1,5})\s*(문제|문항|점|개)?$/)
  if(!part)return
  const points=part[2]==='점'||part[4]==='점',questions=part[2]==='개'||/문제|문항|개/.test(part[4])
  if(points&&questions)return
  return {score:+part[1],max:+part[3],unit:points?'점':questions?'문제':''}
}
const examDateLabel=/^(?:시험|응시|평가|시행|고사)\s*(?:날짜|기간|일(?:자|시)?)(?=[\s:：\d]|$)\s*[:：]?\s*/
const adminLabel=/^(?:출력일(?:자)?|발급일(?:자)?|발행일(?:자)?|인쇄일(?:자)?|생년월일|생일|보호자|연락처|휴대폰|전화번호|주소|성명|이름|학생명|학번|수험번호)(?=[\s:：\d]|$)/
const identityColumn=/^(?:이름|성명|학생명|학생이름|학생성명|학번|학생번호|수험번호|원생번호)$/
const examTitlePattern=/(?:(?:(?:[중고]\s*[1-3]|[중고]등학교|[1-3]\s*학년|[12]\s*학기|학교|학원|국어|영어|수학|과학|사회|주간|월말)\s*){0,6})(?:중간\s*고사|기말\s*고사|단원\s*평가|모의\s*고사|단어\s*(?:시험|테스트)|주간\s*테스트|월말\s*평가|학원\s*시험|개인\s*연습)/

export function reportDetails(raw){
  const boundaries=/[\s|;]+(?=(?:(?:시험|응시|평가|고사|시행)\s*(?:기간|날짜|일(?:자|시)?)|출력일|발행일|발급일|생년월일|연락처|학번|성명)(?=[\s:：\d]|$))/g
  const lines=raw.normalize('NFKC').split(/\r\n?|\n/).flatMap(line=>{
    const inFields=examDateLabel.test(line.trim())||adminLabel.test(line.trim())
    return line.replace(boundaries,gap=>inFields||gap.length>1||/[\t|;]/.test(gap)?'\n':gap).split('\n').map(part=>part.trim())
  })
  const dates=new Set()
  let title='',hasDateLabel=false,uncertain=false
  for(const [index,line] of lines.entries()){
    if(!title&&!adminLabel.test(line)&&!/(?:^문의|다음\s*(?:주|달)|안내문|예정|^안내)/.test(line)){
      // Suggest only recognized title words. Names and identifiers on this line stay in the preview.
      title=line.match(examTitlePattern)?.[0].trim().replace(/\s+/g,' ')||''
    }
    if(!examDateLabel.test(line))continue
    hasDateLabel=true
    if(/기간/.test(line.match(examDateLabel)[0]))uncertain=true
    let value=line.replace(examDateLabel,'')
    if(!value&&/^(?:19|20|21)\d\d/.test(lines[index+1]||''))value=lines[index+1]
    value=value.split(/\s+(?=(?:출력일|생년월일|발급일|발행일|인쇄일|연락처|학번|성명|이름))/)[0]
    let valid=0
    const rest=value.replace(/(?<!\d)((?:19|20|21)\d{2})\s*(?:년|[./-])\s*(\d{1,2})\s*(?:월|[./-])\s*(\d{1,2})(?!\d)\s*(?:일|\.)?/g,(_,y,m,d)=>{
      const iso=y+'-'+m.padStart(2,'0')+'-'+d.padStart(2,'0')
      const day=new Date(iso+'T00:00:00Z')
      if(Number.isFinite(day.getTime())&&day.toISOString().startsWith(iso)){dates.add(iso);valid++}
      else uncertain=true
      return ''
    }).replace(/\([월화수목금토일](?:요일)?\)|\b(?:[01]?\d|2[0-3]):[0-5]\d\b|[~∼–—\s-]/g,'')
    if(!valid||rest)uncertain=true
  }
  const compact=title.replace(/\s/g,'')
  const type=/모의고사/.test(compact)?'모의고사':/학원|단원평가|단어시험|테스트|월말평가/.test(compact)?'학원 시험':
    /중간고사|기말고사/.test(compact)?'학교 내신':/개인연습/.test(compact)?'개인 연습':''
  return {title,type,dates:[...dates],reviewDate:hasDateLabel&&(uncertain||dates.size!==1)}
}


export function parseScores(text){
  const results=[],warnings=[],units=new Set()
  const identities=new Map()
  const roster=()=>({results:[],warnings:[],unit:'점',mixed:false,ambiguous:false,roster:true})
  let vertical=null,horizontal=null,afterDateLabel=false
  function add(subject,val){
    const {unit,...row}=val
    units.add(unit)
    results.push({subject,...row})
  }
  function cell(subject,value,line,limit){
    const val=readScore(value)
    if(limit!==undefined){
      const max=readScore(limit)
      if(!max||max.unit!=='점'||max.max!==undefined||max.score<=0||(val?.max!==undefined&&val.max!==max.score)){
        warnings.push(line);return
      }
      if(val)val.max=max.score
    }
    if(validName(subject)&&val)add(subject,val)
    else warnings.push(line)
  }
  for(const raw of text.split(/\r\n?|\n/)){
    const line=raw.normalize('NFKC')
    if(!line.trim())continue
    // Split before trimming. An empty spreadsheet cell must keep its column.
    const sep=line.includes('\t')?'\t':line.includes('|')?'|':line.includes(',')?',':null
    const cells=sep?line.split(sep).map(s=>s.trim()):line.trim().split(/\s+/)
    const labeled=subjectHeader.test(cells[0])||cells[0]===''
    const cols=labeled?cells.slice(1):cells
    const idCols=cells.map((label,index)=>({label:label.replace(/\s/g,''),index})).filter(c=>identityColumn.test(c.label))
    const tableHeader=cells.some(s=>scoreHeader.test(s)||subjectHeader.test(s))
    if(idCols.length&&!cells.some(s=>subjectHeader.test(s))&&(tableHeader||cells.some(s=>knownSubject.test(s))))return roster()
    const heading=line.trim().match(examDateLabel)||line.trim().match(adminLabel)
    if(heading&&!tableHeader){
      const remainder=line.trim().slice(heading[0].length).replace(/^[:：]\s*/,'')
      afterDateLabel=!remainder&&/일|날짜|기간/.test(heading[0])
      continue
    }
    if(afterDateLabel){
      afterDateLabel=false
      if(/^\s*\d[\d\s년월일.\-/:()월화수목금토]+$/.test(line))continue
    }
    if(cols.length>=2&&cols.every(s=>knownSubject.test(s)||(labeled&&sep&&validName(s)))){
      horizontal=cols;vertical=null;continue
    }
    let nameCol=cells.findIndex(s=>/^(?:과목명?|교과목명?)$/.test(s))
    if(nameCol<0)nameCol=cells.findIndex(s=>subjectHeader.test(s))
    if(nameCol>=0){
      const scoreCol=cells.includes('원점수')?cells.indexOf('원점수'):cells.indexOf('점수')
      horizontal=null;vertical={nameCol,scoreCol,width:cells.length,maxCol:cells.indexOf('만점'),idCols}
      if(scoreCol<0)warnings.push(raw)
      continue
    }
    if(vertical){
      const {nameCol,scoreCol,width}=vertical
      if(scoreCol<0||cells.length!==width)warnings.push(raw)
      else{
        if(validName(cells[nameCol])){
          for(const {label,index} of vertical.idCols){
            const value=cells[index]
            if(!value)continue
            if(identities.has(label)&&identities.get(label)!==value)return roster()
            identities.set(label,value)
          }
        }
        cell(cells[nameCol],cells[scoreCol],raw,cells[vertical.maxCol])
      }
      continue
    }
    if(horizontal){
      const named=scoreHeader.test(cells[0])
      if(!named&&metadata.test(cells[0]))continue
      const values=named||cells.length===horizontal.length+1&&!cells[0]?cells.slice(1):cells
      if(values.length===horizontal.length&&(named||values.every(v=>!v||readScore(v)||/^(결시|-)$/.test(v)))){
        values.forEach((v,i)=>cell(horizontal[i],v,horizontal[i]+' '+(v||'빈칸')))
        horizontal=null
      }else warnings.push(raw)
      continue
    }
    if(sep&&cells.includes('')){warnings.push(raw);continue}
    if(sep&&cells.length===2&&validName(cells[0])){
      cell(cells[0],cells[1],raw);continue
    }
    const t=cells.join(' ').replace(/[:：]/g,' ').replace(/\s+/g,' ').trim()
    const split=t.match(/^([가-힣A-Za-z][가-힣A-Za-z0-9 ·]{0,23}?) (?:원점수 )?([+-]?\d.*)$/)
    if(split&&validName(split[1])&&(!split[1].includes(' ')||knownSubject.test(split[1]))){
      const val=readScore(split[2])
      if(val){add(split[1],val);continue}
    }
    // A photo may place several scores on one line, without visible gaps.
    const together=t.match(/^([가-힣A-Za-z]+)(\d.*)$/)
    const val=readScore(together?together[2]:t)
    if(val&&((together&&knownSubject.test(together[1]))||(!together&&val.max!==undefined))){
      add(together?.[1]||'',val);continue
    }
    const parts=[...t.matchAll(/([가-힣A-Za-z]+[12]?(?= )|[가-힣A-Za-z]+) ?([+-]?\d{1,5}(?:\.\d{1,3})? ?점?) */g)]
    if(parts.length&&parts.map(m=>m[0]).join('')===t&&parts.every(m=>knownSubject.test(m[1]))){
      for(const [,name,value] of parts)add(name,readScore(value.trim()))
    }else warnings.push(raw)
  }
  return {results,warnings,unit:units.has('문제')?'문제':'점',ambiguous:units.has(''),mixed:units.has('문제')&&units.has('점')}
}
export function normalizeMath(value){
  return value.replace(/[！-～]/g,c=>String.fromCharCode(c.charCodeAt(0)-0xfee0))
    .replace(/[−–—]/g,'-').replace(/²/g,'^2').replace(/[×·]/g,'*')
    .replace(/(\d)\s+(?=\d)/g,'$1#').replace(/\s/g,'').toLowerCase()
}

function fraction(numerator,denominator){
  let a=Math.abs(numerator),b=Math.abs(denominator)
  while(b){const remainder=a%b;a=b;b=remainder}
  const top=numerator*Math.sign(denominator)/a,bottom=Math.abs(denominator)/a
  return bottom===1?String(top):top+'/'+bottom
}
function coefficient(value){
  if(value===''||value==='+')return 1
  if(value==='-')return -1
  return Number(value.replace(/\*$/,''))
}
const prettyMath=expression=>expression.replace(/\*/g,' × ').replace(/\+/g,' + ').replace(/(?!^)-/g,' − ')
function affine(expression){
  // Every character must belong to a signed term. Never calculate a substring.
  const terms=expression.match(/[+-]?(?:(?:\d{1,5}\*?)?x|\d{1,5})/g)
  if(!terms||terms.length>8||terms.join('')!==expression||terms.slice(1).some(t=>!/^[-+]/.test(t)))return null
  let x=0,constant=0
  for(const term of terms){
    if(term.endsWith('x'))x+=coefficient(term.replace(/\*?x$/,''))
    else constant+=Number(term)
  }
  return {x,constant}
}
function linearAnswer(question){
  const source=question.replace(/^(?:다음)?(?:일차)?방정식을(?:풀어라|푸시오|푸세요|풀어보세요|풀어보시오)[.:]?/,'')
    .replace(/^(?:(?:다음)?(?:일차)?방정식|solve(?:forx)?):?/,'')
  const requested=source.match(/^([+\-*\dx=]+?)(?:일때|라면|에서)[,:]?([+\-*\dx]+)의값(?:은|을)?(?:구하시오|구하세요|구하여라|구하라|구해라)?$/)
  const equation=requested?requested[1]:source.replace(/(?:의해(?:는|를)?(?:구하시오|구하세요|구하여라|구하라)?|[을를]만족하는x의값[을은]?(?:구하시오|구하세요|구하여라|구하라)?)$/,'')
  const sides=equation.split('=')
  if(sides.length!==2)return null
  const left=affine(sides[0]),right=affine(sides[1]),target=affine(requested?.[2]||'x')
  if(!left||!right||!target)return null
  const a=left.x-right.x,d=right.constant-left.constant
  if(!a)return null
  const x=fraction(d,a),checkValue=left.x*d+left.constant*a
  if(checkValue!==right.x*d+right.constant*a)return null
  const requestedTerm=requested?.[2]||'x',name=prettyMath(requestedTerm)
  const result=fraction(target.x*d+target.constant*a,a)
  const collect=right.x?'양변에서 같은 x항과 상수항을 빼서 x항은 왼쪽에, 수는 오른쪽에 모아요.':
    left.constant?'양변에 같은 계산을 해요. 양변에서 '+Math.abs(left.constant)+(left.constant>0?'만큼 빼요.':'만큼 더해요.'):'x항의 계수를 확인해요.'
  const lines=['답은 '+name+' = '+result+'예요.','',
    '1. '+collect+' 정리한 식은 '+(a===1?'x':a===-1?'−x':a+'x')+' = '+d+'예요.',
    '2. 양변을 '+a+'로 나누면 x = '+x+'예요.']
  if(requestedTerm!=='x')lines.push('3. 문제에서 물은 식은 '+name+'예요. x = '+x+'일 때 이 식의 값은 '+result+'예요.')
  lines.push('검산 · 처음 식 '+prettyMath(equation)+'에서 x = '+x+'일 때 양쪽 모두 '+fraction(checkValue,a)+'예요.')
  return lines.join('\n')
}
function vertexAnswer(question){
  const korean=question.match(/^(?:(?:다음)?(?:이차)?함수[:.]?)?((?:y|f\(x\))=[+\-*\d()x^]+?)(?:의?그래프의?|의)?꼭[짓지]점(?:의?좌표)?[을를은는]?(?:구하시오|구하세요|구하여라|구하라|구해라|찾으세요)?$/)
  const english=question.match(/^(?:find(?:the)?vertexof:?)((?:y|f\(x\))=[+\-*\d()x^]+)$/)
  const expression=(korean||english)?.[1]?.split('=')[1]
  if(!expression)return null
  const shifted=expression.match(/^([+-]?(?:\d{1,5}\*?)?)\(x([+-]\d{1,5})?\)\^2([+-]\d{1,5})?$/)
  if(shifted){
    if(!coefficient(shifted[1]))return null
    const shift=shifted[2]||'',h=-Number(shift),k=Number(shifted[3]||0)
    return '꼭짓점은 ('+h+', '+k+')예요.\n\n1. 괄호 안 '+prettyMath('x'+shift)+'가 0이 되는 값을 찾아요. x = '+h+'예요.\n2. 이 값을 넣으면 제곱 부분은 0이고 y = '+k+'가 돼요.\n3. x = '+h+'를 기준으로 왼쪽과 오른쪽의 제곱값이 같아서 이 직선이 대칭축이에요.'
  }
  const standard=expression.match(/^([+-]?(?:\d{1,5}\*?)?)x\^2([+-].+)?$/)
  if(!standard)return null
  const a=coefficient(standard[1]),rest=affine(standard[2]||'0')
  if(!a||!rest)return null
  const b=rest.x,c=rest.constant,h=fraction(-b,2*a),k=fraction(4*a*c-b*b,4*a)
  return '꼭짓점은 ('+h+', '+k+')예요.\n\n1. ax² + bx + c에서 a = '+a+', b = '+b+', c = '+c+'예요.\n2. 대칭축의 x좌표는 −b/(2a)예요. 여기서는 −('+b+')/(2 × '+a+') = '+h+'예요.\n3. 처음 식 y = '+prettyMath(expression.replace('^2','²'))+'에서 x = '+h+'일 때 y = '+k+'예요. 이 두 값이 꼭짓점의 좌표예요.'
}
export function tutor(value){
  // Keep other instructions, conditions and extra equations for the general explanation path.
  const source=value.trim().replace(/^(?:문제\s*)?\d{1,3}[.)]\s+/,'')
  const question=normalizeMath(source).replace(/^(?:다음)?(?:물음|질문)에답하(?:시오|세요)[.:]?/,'').replace(/[.。?!]+$/,'')
  return vertexAnswer(question)||linearAnswer(question)
}
