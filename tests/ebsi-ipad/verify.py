"""Check playback and count intersections independently at the parabola vertex."""
import ast
from fractions import Fraction
from pathlib import Path
import sys
lines = Path(sys.argv[1]).read_text().splitlines()
assert lines[-1] == 'DONE' and 'model available' in lines
assert '이차방정식과 이차함수' in lines[0] and lines[0].endswith(' | 6')
def media(key):
    return ast.literal_eval(next(x for x in lines if x.startswith(key+' ')).split(' ',1)[1])
before, after, later = map(media, ['before','after','later'])
assert 0 < before[0] < after[0] < later[0] < before[1]
assert all(v[1:] == [before[1],0] for v in [before,after,later])
seen = set()
for line in lines:
    if line.startswith('verified '):
        b,c,d,n = map(int,line.split()[1:])
        x = Fraction(-b,2)
        y = x*x + b*x + c
        assert d == -4*y and n == (2 if y<0 else 1 if y==0 else 0)
        seen.add((b,c))
assert len(seen)==5
print('재생 시간 전진과 다섯 문제의 교점 개수를 확인했어요.')
