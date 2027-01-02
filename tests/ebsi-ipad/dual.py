import pathlib,subprocess,json,sys
base=pathlib.Path(__file__).resolve().parent
dir=base.parents[1]/'reports/dual'
group=sys.argv[1]
items=json.loads((dir/(group+'.json')).read_text())
requests=[dict(question=t['material']+'\n'+t['question'],options=t['choices']) for t in items]
result=json.loads(subprocess.check_output([sys.executable,str(base/'cross-review.py')],input=json.dumps(requests).encode()))
assert len(items)==len(result['answers'])
for t,v in zip(items,result['answers']):v.update(t)
(dir/(group+'-qwen.json')).write_text(json.dumps(result,ensure_ascii=False,indent=1))
