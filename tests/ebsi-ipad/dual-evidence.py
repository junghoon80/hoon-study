import pathlib,json,sys,shutil
out=pathlib.Path(__file__).resolve().parents[2]/'reports/dual'
logs={}
for name,path,count,shots in [('student',sys.argv[1],18,[1,9,14,15,16,17]),('review',sys.argv[2],6,[1,5])]:
    steps=[]
    for i in range(count):
        file=pathlib.Path(path)/f'step{i}'
        item=json.loads(file.with_suffix('.txt').read_text()[9:-1])
        assert (item['width'],item['height'])==(1180,820)
        assert file.with_suffix('.png').stat().st_size>1000
        if i in shots:
            item['capture']=f'{name}-{i}.png'
            shutil.copyfile(file.with_suffix('.png'),out/item['capture'])
        steps.append(item)
    logs[name]=steps
(out/'ipad.json').write_text(json.dumps(logs,ensure_ascii=False,indent=1))
