// Read the displayed material independently. The reference also locks the exact wording.
function calc(r){
 const s=r.s,t=r.skill,l=r.l,m=r.material,nums=m.match(/\d+/g)?.map(Number)||[]
 if(r.draft){
  if(s===0)return nums[1]+'명'
  if(s===1)return m.split(' who ')[0]
  if(s===2)return String(Math.sign(nums[0]**2-4*nums[1])+1)
  if(s===3)return nums[1]/nums[0]+' m/s'
  if(s===4)return (nums[0]/nums[1]).toLocaleString('en-US')+'명/km²'
  return m.split('사건은 ')[1].split(',')[0]
 }
 if(s===0){
  if(t===0)return m.split(' · ')[l===1?2:1].split('.')[0]
  if(t===1)return [nums[1],nums[0],nums[0]-nums[1]][l]+'명'
  if(nums[1]<=nums[0]/2)return null
  return l===2?'전교생의 과반수가 찬성했다.':m.split('. ')[1].split(' '+nums[0])[0]+' 중 찬성이 절반을 넘었다.'
 }
 if(s===1){
  // Reconstruct the main noun and compare the vetted clause attachment.
  const noun=m.split(' ').slice(0,2).join(' ')
  if(l===0)return noun
  const word=['who','which','whose'][t]
  if(l===1)return word
  const choices=[r.ref.answer,r.ref.alternative].filter(o=>o.startsWith(noun+' '+word+' ')&&o.endsWith(m.slice(noun.length)))
  return choices.length===1?choices[0]:null
 }
 if(s===2){
  const a=Number(m.match(/= (\d*)x²/)[1]||1),b=-Number(m.match(/− (\d+)x/)[1]),c=Number(m.split(' + ')[1])
  const h=-b/(2*a),min=a*h*h+b*h+c
  return String([min<0?2:min===0?1:0,h,min][t])
 }
 if(s===3){
  const v=nums[0],time=m.includes(' ms')?nums[1]/1000:nums[1]+(m.includes('정지 2초')?2:0)
  if(t===0)return v/time+' m/s'
  const speed=Number(m.match(/속력 ([\d.]+)/)[1])/(m.includes('km/h')?3.6:1)
  const value=t===1?speed*Number(m.match(/전체 시간 (\d+)/)[1]):v/speed
  return +value.toFixed(6)+(t===1?' m':' 초')
 }
 if(s===4){
  const read=key=>Number(m.match(new RegExp(key+' ([0-9]+)'))?.[1])
  const pop=read('인구'),area=read('면적'),density=read('밀도')
  return [pop/area+' 명/km²',area*density+' 명',pop/density+' km²'][t]
 }
 const [y,z]=r.evidence.match(/\d{4}년/g).map(x=>parseInt(x))
 const pair=m.split(' / ')
 if(t===0)return y+'년'
 if(t===1)return pair[(y<z)!==(l===1)?0:1]
 return Math.abs(y-z)+'년'
}
export function solve(r){
 try{return calc(r)}catch{return null}
}
