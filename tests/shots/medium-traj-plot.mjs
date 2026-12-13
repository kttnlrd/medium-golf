// The punch / full / flop flights side on (M0 evidence): reads trajectories.json (BallSim on
// flat fairway, full power, no wind) and draws it to trajectories.png at deviceScaleFactor 1.
// node tests/shots/medium-traj-plot.mjs [evidence dir]
import { chromium } from '@playwright/test';
import { readFileSync } from 'node:fs';
const dir = process.argv[2] ?? 'production/qa/evidence/m0';
const data = JSON.parse(readFileSync(`${dir}/trajectories.json`, 'utf8'));
const html = `<html><body style="margin:0;background:#f4f1e8;font:14px system-ui"><canvas id=c width=1280 height=560></canvas><script>
const d=${JSON.stringify(data)};const c=document.getElementById('c').getContext('2d');
const col={punch:'#c47a2d',full:'#1d3a2a',flop:'#2f6fd6'};
const panels=[['m6i','6 Iron (65 m)'],['stub','Stub Driver (110 m)']];
panels.forEach(([club,name],k)=>{const x0=60,y0=250+k*280,sx=1100/170,sy=14;
c.strokeStyle='#999';c.beginPath();c.moveTo(x0,y0);c.lineTo(x0+1160,y0);c.stroke();
c.fillStyle='#333';c.font='bold 16px system-ui';c.fillText(name+': punch (low), full, flop (high), to rest',x0,y0-190);
c.font='12px system-ui';for(let m=0;m<=170;m+=10){c.fillText(m,x0+m*sx-6,y0+16);}
for(const sh of ['punch','full','flop']){const r=d[club+':'+sh];c.strokeStyle=col[sh];c.lineWidth=3;c.beginPath();
r.pts.forEach(([x,y],i)=>i?c.lineTo(x0+x*sx,y0-y*sy):c.moveTo(x0+x*sx,y0-y*sy));c.stroke();
c.fillStyle=col[sh];c.beginPath();c.arc(x0+r.rest*sx,y0,5,0,7);c.fill();
const top=Math.max(...r.pts.map(p=>p[1]));c.font='bold 13px system-ui';
c.fillText(sh+': carry '+r.carry+' m, rest '+r.rest+' m, apex '+top.toFixed(1)+' m',x0+840,y0-170+['punch','full','flop'].indexOf(sh)*18);}});
</script></body></html>`;
const b = await chromium.launch();
const p = await b.newPage({ viewport: { width: 1280, height: 560 }, deviceScaleFactor: 1 });
await p.setContent(html);
await p.screenshot({ path: `${dir}/trajectories.png` });
await b.close();
