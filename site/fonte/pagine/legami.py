import re,os,urllib.parse as u
import os; S=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../'); P={p:open(S+p).read() for p in os.listdir(S) if p.endswith('.html')}; bad=[];tot=0
for p,s in P.items():
  for k in re.findall(r'(?:href|src)="([^"]+)"',s):
    if re.match(r'(https?:|mailto:|data:|tel:|professionista/|paziente/)',k) or "'" in k: continue
    tot+=1; f,_,a=k.partition('#'); f=f.split('?')[0] or p
    if not os.path.exists(S+f): bad.append((p,k))
    elif a and f in P and f'id="{a}"' not in P[f]: bad.append((p,k))
print(tot,'collegamenti, rotti:',bad)
