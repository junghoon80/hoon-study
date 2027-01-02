import json,pathlib,sys,re
out=pathlib.Path(__file__).resolve().parents[2]/'reports/field'
data={}
for path in sys.argv[1:]:
 for block in pathlib.Path(path).read_text().split('LESSON ')[1:]:
  code,url=block.splitlines()[0].split()
  title=block.splitlines()[1][6:]
  if 'CHECK_TITLE' in block:continue
  rec=data.setdefault(code,dict(url=url,title=title,frames={}))
  assert rec['title']==title and rec['url']==url
  for key,a,b in re.findall(r'^FRAME (\S+) (\S+) (\S+)',block,re.M):
   if float(b)>float(a):rec['frames'][key]=[round(float(a),2),round(float(b),2)]
prev=(out.parent/'subjects/sources.json').read_text()
for code,lid,sid,title in json.loads((out/'lessons.json').read_text()):
 rec=data[code]
 assert title in rec['title'] and 'LS'+lid in rec['url'] and 'LS'+lid not in prev and 'S'+sid in rec['url'],code
for line in (out/'drafts.psv').read_text().splitlines():
 key=line.split('|')[0]
 assert key in data[key[:2]]['frames'],key
assert len(data)==18
(out/'playback.json').write_text(json.dumps(data,ensure_ascii=False,indent=1))
print(len(data),sum(len(t['frames']) for t in data.values()))
