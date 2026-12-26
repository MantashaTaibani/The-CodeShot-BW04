export const WEIGHT={Critical:25,High:15,Medium:8,Low:3}
export const open=f=>f.filter(x=>x.status!=='Resolved')
// 100 means no open findings; each finding adds a weighted penalty.
export const score=f=>Math.round(10000/(100+open(f).reduce((s,x)=>s+WEIGHT[x.severity],0)))
export const prioritize=f=>[...open(f)].sort((a,b)=>WEIGHT[b.severity]-WEIGHT[a.severity])
