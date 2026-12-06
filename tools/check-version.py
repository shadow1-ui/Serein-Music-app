from pathlib import Path
import json,re
p=Path(__file__).resolve().parents[1];j=json.loads((p/'version.json').read_text());v=j['version'];assert re.fullmatch(r'\d+\.\d+\.\d+',v);assert isinstance(j['androidVersionCode'],int)
web=re.search(r"const VERSION\s*=\s*['\"]([^'\"]+)",(p/'web/app.js').read_text())[1]
win=json.loads((p/'windows/app/package.json').read_text())['version'];nsi=re.search(r'!define VER "([^"]+)"',(p/'windows/pulse.nsi').read_text())[1]
assert web==win==nsi==v,{'version.json':v,'web':web,'windows':win,'installer':nsi}
print('PASS consistent version:',v,'Android code:',j['androidVersionCode'])
