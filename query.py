import subprocess, json, sys, pathlib, tempfile
from hashlib import sha256
p = pathlib.Path('skills.v5').resolve()
with tempfile.TemporaryDirectory() as tmp:
    config = pathlib.Path(tmp)/'mcp.json'
    subprocess.run(['knolo','mount','add','sha256:'+sha256(p.read_bytes()).hexdigest(),'--path',str(p),'--policy',str(p.with_name('policy.json')),'--config',str(config),'--id','skills','--agent','receiver','--audit-dir',tmp+'/audit'],check=True,stdout=subprocess.DEVNULL)
    with subprocess.Popen(['knolo-mcp','--config',str(config)],stdin=subprocess.PIPE,stdout=subprocess.PIPE,text=True) as server:
        def call(i,method,params):
            msg=dict(jsonrpc='2.0',method=method,params=params)
            if i: msg['id']=i
            print(json.dumps(msg),file=server.stdin,flush=True)
            if i:
                reply=json.loads(server.stdout.readline())
                if 'error' in reply: raise ValueError(reply['error'])
                return reply['result']
        call(1,'initialize',dict(protocolVersion='2025-11-25',clientInfo=dict(name='clock-demo',version='1'),capabilities={}))
        call(None,'notifications/initialized',{})
        for i,rule in enumerate(['foldcheck','gapcheck','offsetcheck'],2):
            result=call(i,'tools/call',dict(name='knolo_search', arguments=dict(query=rule)))
            data=json.loads(result['content'][0]['text'])
            if len(data['hits']) != 1 or rule not in data['hits'][0]['excerpt']:
                raise ValueError('Unexpected search result')
            receipt = data['receipts'][0]['receiptId']
            bundle=rule+'.receipt.json'
            subprocess.run(['knolo','receipt','export',receipt,'--config',str(config),'--out',bundle,'--redact'],check=True,stdout=subprocess.DEVNULL)
            for op in ('verify','cite'):
                output=subprocess.check_output(['knolo','receipt',op,bundle,'--pack','skills.v5'])
                pathlib.Path(rule+'.'+op+'.json').write_bytes(output)
            print(rule,receipt,'verified and cited')
        server.stdin.close()
