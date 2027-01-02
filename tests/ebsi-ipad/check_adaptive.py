"""Verify the displayed equations, not just the generator's own parameter fields."""
import json, re, sys, ast
from collections import Counter
from pathlib import Path

root=Path(sys.argv[1])
sets=json.loads((root/'sets.json').read_text())
log=(root/'result.txt').read_text()
assert log.rstrip().endswith('DONE') and 'hard true' in log
def polynomial(raw):
    expr=raw.replace(' ','').replace('−','-')
    assert re.fullmatch(r'-?x²([+-]\d*x)?([+-]\d+)?',expr),expr
    def value(x):
        parts=re.findall(r'[+-]?[^+-]+',expr)
        def parse(p):
            digits=p.split('x')[0]
            a={'':1,'+':1,'-':-1}.get(digits)
            return (int(digits) if a is None else a)*(x*x if '²' in p else x if 'x' in p else 1)
        return sum(map(parse,parts))
    return value
def verify(q):
    p=q['prompt']
    if p.startswith('f(x)'):
        f,g=map(polynomial,re.match(r'f\(x\) = (.+?), g\(x\) = (.+?)일 때',p).groups())
        assert '2f(x) + 3g(x)' in p and 'x좌표 합' in p
        curve=lambda x:2*f(x)+3*g(x)
        # Interpolate the quadratic through three points and apply Vieta.
        b=(curve(1)-curve(-1))/2
        c=curve(0)
        a=curve(1)-b-c
        assert a!=0 and b*b>4*a*c and q['answer']==-b/a
    else:
        curve=polynomial(re.match(r'y = (.+?)의 그래프',p)[1])
        if q['level']==0:
            minimum=min(curve(x) for x in range(-30,31))
            assert q['answer']==(2 if minimum<0 else 1 if minimum==0 else 0)
        else:
            slope=re.search(r'직선 y = (-?\d+)x',p)
            m=int(slope[1]) if slope else 0
            delta=[curve(x)-m*x for x in range(-30,31)]
            assert min(delta)==q['answer'] and delta.count(q['answer'])==1
for score in [40,90]:
    full=sets[f'{score}-30']
    assert sets[f'{score}-15']==full[:15]
    assert len(set(q['prompt'] for q in full))==30
    for q in full:verify(q)
    flags=[]
    for n in [15,30]:
        data=sets[f'{score}-{n}']
        counts=Counter(q['level'] for q in data)
        assert [counts[i] for i in range(3)]==[v*n//15 for v in ([8,5,2] if score==40 else [3,5,7])]
        timing=re.search(rf'generated {score} {n} (\[.*?\]) (\[.*?\])',log)
        start,end=map(ast.literal_eval,timing.groups())
        finish=ast.literal_eval(re.search(rf'finished {score} {n} (\[.*?\])',log)[1])
        assert 0<start[0]<end[0]<finish[0] and all(v[1:]==start[1:] and v[2]==0 for v in (start,end,finish))
        for j in [0,5,10]:
            r=json.loads(re.search(rf'review {score} {n} {j} (\[.*?\])',log)[1])
            assert len(r)==5
            flags.extend(r)
        print(score,n,counts,'review',sum(flags),'held',[i+1 for i,v in enumerate(flags) if not v],'seconds',round(finish[0]-start[0],2),'variants',sum(q['source']=='판서 유형 변형' for q in data))
