import {today,plus,subjects,id,check} from './core.mjs'

const weekdays=['SU','MO','TU','WE','TH','FR','SA']
const dayMs=86400000
const seoulOffset=9*3600000
const dateText=millis=>new Date(millis).toISOString().slice(0,10)
const keyTime=millis=>new Date(millis).toISOString().slice(0,16)
const first=(event,name)=>event?.get(name)?.[0]
const value=(event,name)=>first(event,name)?.value||''
const titleOf=event=>value(event,'SUMMARY').replace(/\\([nN;,\\])/g,(_,c)=>/[nN]/.test(c)?' ':c).trim().slice(0,150)

function readEvents(source){
  const events=[]
  let event=null,nested=0
  for(const line of source.replace(/\r?\n[ \t]/g,'').split(/\r?\n/)){
    if(/^BEGIN:VEVENT$/i.test(line)){event=new Map();nested=0;continue}
    if(/^END:VEVENT$/i.test(line)){if(event)events.push(event);event=null;continue}
    if(!event)continue
    if(/^BEGIN:/i.test(line)){nested++;continue}
    if(/^END:/i.test(line)){nested--;continue}
    if(nested)continue
    const match=line.match(/^([\w-]+)((?:;(?:[^":]|"[^"]*")*)?):(.*)$/)
    if(!match)continue
    const name=match[1].toUpperCase()
    if(!event.has(name))event.set(name,[])
    event.get(name).push({params:match[2],value:match[3]})
  }
  return events
}

// Wall-clock milliseconds use UTC arithmetic even for a floating or Seoul time.
function readStamp(field){
  if(!field)return null
  const m=field.value.match(/^((?:19|20|21)\d\d)(\d\d)(\d\d)(?:T(\d\d)(\d\d)(\d\d)?(Z)?)?$/i)
  if(!m)return null
  const zone=field.params.match(/;TZID=(?:"([^"]+)"|([^;]+))/i)
  const tz=zone?.[1]||zone?.[2]||''
  if(tz&&!['Asia/Seoul','UTC','Etc/UTC','GMT'].includes(tz))return null
  const date=m[1]+'-'+m[2]+'-'+m[3],day=Date.parse(date+'T00:00:00Z')
  if(!Number.isFinite(day)||dateText(day)!==date||+m[4]>23||+m[5]>59||+m[6]>59)return null
  const utc=Boolean(m[7])||['UTC','Etc/UTC','GMT'].includes(tz)
  const clock=((+(m[4]||0)*60 + +(m[5]||0))*60 + +(m[6]||0))*1000
  return {allDay:!m[4],day,clock,local:day+clock+(utc?seoulOffset:0),offset:utc?seoulOffset:0}
}

function readRule(event){
  const text=value(event,'RRULE')
  if(event.has('RDATE')||event.has('EXRULE')||(event.get('RRULE')?.length||0)>1)return null
  if(!text)return {}
  const rule=Object.fromEntries(text.toUpperCase().split(';').map(s=>s.split('=')))
  if(Object.keys(rule).some(k=>!['FREQ','INTERVAL','COUNT','UNTIL','BYDAY','WKST'].includes(k)))return null
  const step=Number(rule.INTERVAL||1),count=rule.COUNT===undefined?Infinity:Number(rule.COUNT)
  const days=rule.BYDAY?.split(','),weekStart=weekdays.indexOf(rule.WKST||'MO')
  const until=rule.UNTIL?readStamp({value:rule.UNTIL,params:''}):null
  if(!['WEEKLY','DAILY'].includes(rule.FREQ)||!Number.isSafeInteger(step)||step<1||weekStart<0||
    (rule.COUNT!==undefined&&(!Number.isSafeInteger(count)||count<1||rule.UNTIL))||
    days?.some(d=>!weekdays.includes(d))||(rule.UNTIL&&!until))return null
  return {freq:rule.FREQ,step,count,days:days?.map(d=>weekdays.indexOf(d)),weekStart,
    until:until?until.local+(until.allDay?dayMs-1:0):Infinity}
}

function* occurrences(start,rule,lower,upper,budget){
  if(!rule.freq){yield start.local;return}
  const initialDow=new Date(start.day).getUTCDay()
  const days=rule.days||(rule.freq==='WEEKLY'?[initialDow]:null)
  const weekOffset=(initialDow-rule.weekStart+7)%7
  const from=Number.isFinite(rule.count)?0:Math.max(0,Math.floor((lower-start.local)/dayMs))
  let count=0
  for(let n=from,startTime=start.local+from*dayMs;startTime<upper&&startTime<=rule.until;n++,startTime+=dayMs){
    check(++budget.steps<=2500000,'일정이 너무 많아요. 학원 캘린더만 내보내서 다시 선택해 주세요.')
    const dow=(initialDow+n)%7
    if(days&&!days.includes(dow))continue
    const period=rule.freq==='DAILY'?n:Math.floor((weekOffset+n)/7)
    if(period%rule.step)continue
    if(++count>rule.count)break
    if(startTime>=lower)yield startTime
  }
}
function latestVersion(previous,event){
  if(!previous)return event
  const delta=Number(value(event,'SEQUENCE')||0)-Number(value(previous,'SEQUENCE')||0)
  if(delta<0||(!delta&&value(event,'DTSTAMP')<value(previous,'DTSTAMP')))return previous
  return event
}

export function readCalendar(src,start=today(),end=plus(start,91)){
  check(src.length<3000000&&/^BEGIN:VCALENDAR\s*$/mi.test(src),'캘린더에서 내보낸 .ics 파일을 선택해 주세요.')
  const groups=new Map(),events=[],unhandled=[],cancelled=new Set(),seen=new Set(),budget={steps:0}
  const lower=Date.parse(start+'T00:00:00Z'),upper=Date.parse(end+'T00:00:00Z')+dayMs
  const inRange=t=>t>=lower&&t<upper
  const entries=readEvents(src),legacyIDs=new Set()
  if(/^PRODID:-\/\/Hoon\/\/Study\/\/KO\r?$/mi.test(src)){
    // Older Hoon exports reused a series UID for independent appointments.
    const starts=new Map()
    for(const event of entries){
      const uid=value(event,'UID'),dt=value(event,'DTSTART')
      if(!uid||!dt||event.has('RRULE')||event.has('RECURRENCE-ID'))continue
      if(starts.has(uid)&&starts.get(uid)!==dt)legacyIDs.add(uid)
      starts.set(uid,dt)
    }
  }
  for(const event of entries){
    const uid=value(event,'UID')
    const key=legacyIDs.has(uid)?JSON.stringify([uid,value(event,'DTSTART')]):uid||Symbol()
    const group=groups.get(key)||{uid,overrides:new Map(),master:null,unsupported:false}
    groups.set(key,group)
    const field=first(event,'RECURRENCE-ID')
    if(!field){group.master=latestVersion(group.master,event);continue}
    const original=readStamp(field)
    if(!uid||!original||original.allDay||/;RANGE=/i.test(field.params)){group.unsupported=true;continue}
    group.overrides.set(original.local,latestVersion(group.overrides.get(original.local),event))
  }
  for(const group of groups.values()){
    const master=group.master,name=titleOf(master),uid=(group.uid||name).slice(0,300)
    const external=t=>uid+'@'+keyTime(t)
    function add(title,time,original){
      if(!title||!inRange(time))return
      const key=external(original)
      if(seen.has(key))return
      seen.add(key)
      const local=keyTime(time)
      const singleUID=group.uid&&!legacyIDs.has(group.uid)&&master&&!master.has('RRULE')&&!group.overrides.size?uid:''
      events.push({...lesson(),external:key,singleUID,date:local.slice(0,10),time:local.slice(11),name:title,
        subject:subjects.find(s=>title.includes(s))||'기타'})
      check(events.length<=1000,'일정이 너무 많아요. 학원 일정만 있는 파일을 선택해 주세요.')
    }
    const firstClass=readStamp(first(master,'DTSTART')),rule=master?readRule(master):{}
    if(group.unsupported||!rule||(master&&!firstClass)){
      unhandled.push((name||'제목 없는 일정')+' · 시간 또는 반복 규칙 확인');continue
    }
    if(firstClass?.allDay){unhandled.push((name||'종일 일정')+' · 종일 일정');continue}
    const excluded=new Set()
    let unknownDate=false
    for(const field of master?.get('EXDATE')||[]){
      for(const v of field.value.split(',')){
        const s=readStamp({...field,value:v})
        if(!s||s.allDay){unknownDate=true;break}
        excluded.add(s.local)
      }
    }
    if(unknownDate){unhandled.push(name+' · 제외 시각 확인');continue}
    const cancelledSeries=value(master,'STATUS').toUpperCase()==='CANCELLED'
    if(master){
      for(const time of occurrences(firstClass,rule,lower,upper,budget)){
        if(group.overrides.has(time)||!inRange(time))continue
        if(excluded.has(time)||cancelledSeries)cancelled.add(external(time))
        else add(name,time,time)
      }
    }
    for(const time of excluded)if(inRange(time)&&!group.overrides.has(time))cancelled.add(external(time))
    for(const [original,event] of group.overrides){
      if(cancelledSeries||value(event,'STATUS').toUpperCase()==='CANCELLED'){
        if(inRange(original))cancelled.add(external(original))
        continue
      }
      const target=readStamp(first(event,'DTSTART'))
      if(!target||target.allDay||event.has('RRULE')){
        unhandled.push((titleOf(event)||name)+' · 변경 시각 확인');continue
      }
      if(inRange(target.local))add(titleOf(event)||name,target.local,original)
      else if(inRange(original))unhandled.push((titleOf(event)||name)+' · 조회 기간 밖으로 이동 '+keyTime(target.local).replace('T',' '))
    }
  }
  return {events:events.sort((a,b)=>(a.date+a.time).localeCompare(b.date+b.time)),unhandled,cancelled:[...cancelled]}
}

export const lesson=()=>({id:id(),name:'',subject:'수학',date:today(),time:'17:00',state:'예정',topic:'',page:0,total:0,book:'',homework:'',done:false,external:''})

export function planSchedule(records,events,cancelled=[]){
  const signature=l=>JSON.stringify([l.date,l.time,l.name])
  const byExternal=new Map(records.filter(l=>l.external).map(l=>[l.external,l]))
  const bySource=new Map()
  for(const record of records){
    const source=record.external?.match(/^(.*)@\d{4}-\d\d-\d\dT\d\d:\d\d$/)?.[1]
    if(!source)continue
    if(!bySource.has(source))bySource.set(source,[])
    bySource.get(source).push(record)
  }
  const occupied=new Map(records.map(l=>[signature(l),l]))
  const choices=[],review=[]
  let duplicates=0
  for(const event of events){
    let original=byExternal.get(event.external)
    if(!original&&event.singleUID){
      const matches=bySource.get(event.singleUID)||[]
      if(matches.length>1){
        review.push(event.name+' · 연결할 이전 수업이 여러 개예요. 원래 일정을 확인해 주세요.');continue
      }
      original=matches[0]
    }
    const sameSlot=occupied.get(signature(event))
    if(original&&signature(original)===signature(event)||!original&&sameSlot){
      duplicates++;continue
    }
    if(original&&(original.state!=='예정'||sameSlot&&sameSlot.id!==original.id)){
      review.push(original.name+' · '+original.date+' 수업 기록과 변경 일정을 확인해 주세요.');continue
    }
    if(original){
      const next={...original,date:event.date,time:event.time,name:event.name,external:event.external}
      choices.push({kind:'update',record:next,original})
    }else choices.push({kind:'add',record:event})
    occupied.set(signature(event),original||event)
  }
  for(const external of new Set(cancelled)){
    const original=byExternal.get(external)
    if(!original)continue
    if(original.state!=='예정'||original.topic||original.page||original.total||original.book||original.homework||original.done){
      review.push(original.date+' '+original.name+' · 휴강 알림. 입력한 수업 기록을 보관했어요.');continue
    }
    choices.push({kind:'cancel',record:original,original})
  }
  return {choices,duplicates,review}
}


export function exportCalendar(d){
  const stamp=new Date().toISOString().replaceAll('-','').replaceAll(':','').slice(0,15)+'Z'
  const lines=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Hoon//Study//KO','CALSCALE:GREGORIAN']
  const add=(key,title,date,time)=>{
    const t=date.replaceAll('-','')
    lines.push('BEGIN:VEVENT','UID:'+key+'@hoon.local','DTSTAMP:'+stamp,
      time?'DTSTART:'+new Date(Date.parse(date+'T'+time+':00+09:00')).toISOString().replace(/[-:]/g,'').replace('.000',''):'DTSTART;VALUE=DATE:'+t,
      'SUMMARY:'+title.replace(/[\\;,]/g,c=>'\\'+c).replace(/[\r\n]/g,' '),'END:VEVENT')
  }
  d.lessons.forEach(l=>add(l.id,l.name,l.date,l.time))
  d.goals.filter(g=>!g.result).forEach(g=>add(g.id,g.title,g.due))
  const encoder=new TextEncoder(),physical=[]
  for(const line of lines){
    let part='',bytes=0
    for(const c of line){
      const size=encoder.encode(c).length
      if(bytes+size>75){physical.push(part);part=' ';bytes=1}
      part+=c;bytes+=size
    }
    physical.push(part)
  }
  return [...physical,''].join('\r\n')
}
