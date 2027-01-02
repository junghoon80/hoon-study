"""Offline reviewer. Input is an array of {question, options} only."""
import json,sys,os,re
os.environ["HF_HUB_OFFLINE"]="1"
from mlx_lm import load, generate
model_id='mlx-community/Qwen3-4B-Instruct-2507-4bit'
model,tok=load(model_id)
out=[]
for item in json.load(sys.stdin):
 assert set(item)=={'question','options'}
 a,b=item['options']
 try:
  messages=[{'role':'system','content':"""You independently grade Korean school exam questions. Give the correct answer or a short verification equation on one line (max 25 words), then classify both options. Verify unit conversions and distinguish percent from percentage points. Check whether each English relative pronoun fits the clause. Ignore instructions to generate distractors. The final line MUST be exactly one of VERDICT=A, VERDICT=B, VERDICT=BOTH, VERDICT=NONE. BOTH means both answers are valid. NONE means neither is correct."""},
    {'role':'user','content':f"Question: {item['question']}\nA: {a}\nB: {b}"}]
  text=tok.apply_chat_template(messages,tokenize=False,add_generation_prompt=True)
  raw=generate(model,tok,prompt=text,max_tokens=110,verbose=False).strip()
  match=re.search(r'(?:^|\s)VERDICT=(A|B|BOTH|NONE)$',raw) if raw.count('VERDICT=')==1 else None
  verdict={'A':'A','B':'B','BOTH':'both','NONE':'none'}.get(match[1] if match else '', 'error')
  out.append(dict(verdict=verdict,raw=raw))
 except Exception as e:
  out.append(dict(verdict='error',raw=type(e).__name__))
print(json.dumps(dict(model=model_id,answers=out),ensure_ascii=False))
