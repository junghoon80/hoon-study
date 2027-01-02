"""Blind option review. No source keys, corrections or explanations enter the reviewer."""
import os,sys,json,pathlib
os.environ['HF_HUB_OFFLINE']='1'
from mlx_lm import load
from mlx_lm.generate import batch_generate
p=pathlib.Path('reports/field')
model_id='mlx-community/Qwen3-4B-Instruct-2507-4bit'
model,tok=load(model_id)
grounded='--evidence' in sys.argv
notes=dict(line.split('|') for line in (p/'notes.psv').read_text().splitlines())
evidence={}
cache=p/('grounded.json' if grounded else 'review.json')
out=json.loads(cache.read_text()) if cache.exists() else {}
for line in (p/sys.argv[1]).read_text().splitlines():
 if not line:continue
 ref,q,a,b,reason=line.split('|')
 opts=sorted([a,b])
 key=json.dumps([q,*opts],ensure_ascii=False)
 evidence[key]=notes[ref]
 if key in out:continue
 out[key]=None
todo=[k for k,v in out.items() if not v]
for i in range(0,len(todo),8):
 batch=todo[i:i+8];inputs=[]
 for k in batch:
  q,a,b=json.loads(k)
  if grounded:q='Lecture note: '+evidence[k]+'\nQuestion: '+q
  for x,y in [(a,b),(b,a)]:
   messages=[{'role':'system','content':'Independently solve this Korean high-school question. Give a very short verification equation or grammatical or factual evidence in one line (max 20 words), then classify both options. End with exactly VERDICT=A or VERDICT=B if one option is correct, VERDICT=BOTH if both are correct or VERDICT=NONE if neither is correct.'},{'role':'user','content':f'{q}\nA: {x}\nB: {y}'}]
   inputs.append(tok.apply_chat_template(messages,tokenize=True,add_generation_prompt=True))
 results=batch_generate(model,tok,inputs,max_tokens=112,verbose=False).texts
 for j,k in enumerate(batch):out[k]=[v.strip() for v in results[2*j:2*j+2]]
 cache.write_text(json.dumps({k:v for k,v in out.items() if v},ensure_ascii=False,indent=1))
 print(i+len(batch),flush=True)
