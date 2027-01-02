import json, pathlib, os
os.environ['HF_HUB_OFFLINE']='1'
from mlx_lm import load,generate
folder=pathlib.Path(__file__).resolve().parents[2]/'reports/dual'
model,tok=load('mlx-community/Qwen3-4B-Instruct-2507-4bit')
draft={}
for t in json.loads((folder/'supported.json').read_text())[-6:]:
    question=t['material'].split('. ',1)[1]+' '+t['question']
    prompt=tok.apply_chat_template([{'role':'user','content':question+' 정답표를 만들어요. 계산 결과 숫자와 단위만 한 줄에 쓰세요. 예: 8 m/s'}],tokenize=False,add_generation_prompt=True)
    draft[t['id']]=dict(question=question,value=generate(model,tok,prompt=prompt,max_tokens=36,verbose=False).strip())
(folder/'numeric.json').write_text(json.dumps(draft,ensure_ascii=False,indent=1))
