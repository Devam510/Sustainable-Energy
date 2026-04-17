/* ── THEME ── */
function toggleTheme(){
  const h=document.documentElement,next=h.getAttribute('data-theme')==='dark'?'light':'dark';
  h.setAttribute('data-theme',next);localStorage.setItem('cs-theme',next);
  setTimeout(rebuildAllCharts,50);
}
(()=>{const s=localStorage.getItem('cs-theme');if(s)document.documentElement.setAttribute('data-theme',s);})();

/* ── NAV ── */
function goPage(id,btn){
  document.querySelectorAll('.page').forEach(p=>p.classList.remove('active'));
  document.querySelectorAll('.nav-tab').forEach(t=>t.classList.remove('active'));
  document.getElementById('page-'+id).classList.add('active');
  btn.classList.add('active');
}

/* ── PRICING DATA ── */
const P={
  aws:{compute:.0464,ram:.00587,storage:.023,transfer:.09,green:65,co2:.38,label:'Amazon Web Services',color:'#ff9900',tagline:'Largest ecosystem',commit:'Net zero by 2040'},
  gcp:{compute:.0430,ram:.00575,storage:.020,transfer:.080,green:91,co2:.16,label:'Google Cloud Platform',color:'#4285f4',tagline:'Best carbon footprint',commit:'Carbon-free 24/7 by 2030'},
  azure:{compute:.0500,ram:.00630,storage:.018,transfer:.087,green:78,co2:.29,label:'Microsoft Azure',color:'#008ad7',tagline:'Enterprise-first hybrid cloud',commit:'Carbon negative by 2030'}
};
const RF={us:1.0,eu:1.08,ap:1.12,in:.92};

/* ── RANGE SLIDERS ── */
function sync(key,el,sfx){
  const v=+el.value;
  el.style.setProperty('--pct',((v-+el.min)/(+el.max-+el.min)*100).toFixed(1)+'%');
  document.getElementById('v-'+key).textContent=v+sfx;
  recalc();
}
document.querySelectorAll('input[type=range]').forEach(r=>{
  r.style.setProperty('--pct',((+r.value-+r.min)/(+r.max-+r.min)*100).toFixed(1)+'%');
});

/* ── COST CALC ── */
let chartBar,chartDonut,chartGreen;
function calcProv(p,i){
  const c=p.compute*i.vcpu*i.hours*i.rf,r=p.ram*i.ram*i.hours*i.rf,s=p.storage*i.storage*i.rf,t=p.transfer*i.transfer*i.rf;
  return{compute:c,ram:r,storage:s,transfer:t,total:c+r+s+t};
}
function recalc(){
  const i={vcpu:+document.getElementById('r-vcpu').value,ram:+document.getElementById('r-ram').value,storage:+document.getElementById('r-storage').value,transfer:+document.getElementById('r-transfer').value,hours:+document.getElementById('r-hours').value,rf:RF[document.getElementById('region').value]};
  const res={aws:calcProv(P.aws,i),gcp:calcProv(P.gcp,i),azure:calcProv(P.azure,i)};
  const tots={aws:res.aws.total,gcp:res.gcp.total,azure:res.azure.total};
  const best=Object.keys(tots).reduce((a,b)=>tots[a]<tots[b]?a:b);
  const maxV=Math.max(...Object.values(tots));

  // Stat tiles
  document.getElementById('stat-tiles').innerHTML=Object.keys(P).map(k=>{
    const pct=(res[k].total/maxV*100).toFixed(0),isBest=k===best;
    return`<div class="stat-tile"><div class="stat-provider"><div class="provider-dot" style="background:${P[k].color}"></div><div class="provider-name" style="color:${P[k].color}">${k.toUpperCase()}</div></div><div class="stat-cost">$${res[k].total.toFixed(2)}</div><div class="stat-sub">${P[k].label}</div><div class="stat-bar" style="background:${P[k].color};width:${pct}%;opacity:.75"></div>${isBest?`<div class="best-tag" style="background:${P[k].color}22;color:${P[k].color};border:1px solid ${P[k].color}44">✓ Best Price</div>`:''}</div>`;
  }).join('');

  // Breakdown table
  document.getElementById('breakdown-body').innerHTML=['compute','ram','storage','transfer'].map(c=>`<tr><td style="color:var(--text-sub);font-size:.81rem">${c.charAt(0).toUpperCase()+c.slice(1)}</td>${Object.keys(P).map(k=>`<td>$${res[k][c].toFixed(2)}</td>`).join('')}</tr>`).join('')+`<tr class="trow"><td>Total / Month</td>${Object.keys(P).map(k=>`<td>$${res[k].total.toFixed(2)}</td>`).join('')}</tr>`;

  // Green cards
  document.getElementById('green-cards').innerHTML=Object.keys(P).map(k=>{
    const kwh=(res[k].compute/0.05)*0.3,co2=(kwh*P[k].co2).toFixed(2),gs=P[k].green;
    const dash=2*Math.PI*37,off=dash*(1-gs/100);
    const col=gs>=85?'#00d67a':gs>=70?'#ffb800':'#ff4466';
    return`<div class="pgcard"><div class="green-ring"><svg width="88" height="88" viewBox="0 0 88 88"><circle cx="44" cy="44" r="37" fill="none" stroke="var(--bg-input)" stroke-width="7"/><circle cx="44" cy="44" r="37" fill="none" stroke="${col}" stroke-width="7" stroke-dasharray="${dash.toFixed(1)}" stroke-dashoffset="${off.toFixed(1)}" stroke-linecap="round" style="transition:stroke-dashoffset .6s ease"/></svg><div class="green-ring-val" style="color:${col}">${gs}<div class="green-ring-lbl">/ 100</div></div></div><div class="pginfo"><p style="color:${P[k].color}">${k.toUpperCase()} — ${P[k].label}</p><small>${P[k].commit}</small><div class="co2">~${co2} kg CO₂/mo · ${kwh.toFixed(0)} kWh</div></div></div>`;
  }).join('');

  buildCostCharts(res,i);
}

function isDark(){return document.documentElement.getAttribute('data-theme')==='dark';}
function gc(){return isDark()?'rgba(255,255,255,0.06)':'rgba(0,0,0,0.07)';}
function lc(){return isDark()?'#5a6f96':'#8a9bbf';}

function buildCostCharts(res,i){
  const ks=['aws','gcp','azure'],cls=['#ff9900','#4285f4','#008ad7'],comps=['Compute','RAM','Storage','Transfer'];
  if(chartBar)chartBar.destroy();
  chartBar=new Chart(document.getElementById('chartBar'),{type:'bar',data:{labels:comps,datasets:ks.map((k,x)=>({label:k.toUpperCase(),data:comps.map(c=>+res[k][c.toLowerCase()].toFixed(2)),backgroundColor:cls[x]+'bb',borderColor:cls[x],borderWidth:1,borderRadius:4}))},options:{responsive:true,maintainAspectRatio:false,plugins:{legend:{labels:{color:lc(),font:{size:11}}}},scales:{x:{grid:{color:gc()},ticks:{color:lc()}},y:{grid:{color:gc()},ticks:{color:lc(),callback:v=>'$'+v}}}}});

  if(chartDonut)chartDonut.destroy();
  chartDonut=new Chart(document.getElementById('chartDonut'),{type:'doughnut',data:{labels:['AWS','GCP','Azure'],datasets:[{data:ks.map(k=>+res[k].total.toFixed(2)),backgroundColor:cls.map(c=>c+'bb'),borderColor:cls,borderWidth:2}]},options:{responsive:true,maintainAspectRatio:false,cutout:'60%',plugins:{legend:{labels:{color:lc(),font:{size:11}}}}}});

  if(chartGreen)chartGreen.destroy();
  chartGreen=new Chart(document.getElementById('chartGreen'),{type:'bar',data:{labels:['AWS','GCP','Azure'],datasets:[{label:'Green Score',data:[P.aws.green,P.gcp.green,P.azure.green],backgroundColor:cls.map(c=>c+'66'),borderColor:cls,borderWidth:1,borderRadius:4,yAxisID:'y'},{label:'CO₂ kg/mo',data:ks.map(k=>+((res[k].compute/0.05)*0.3*P[k].co2).toFixed(2)),type:'line',borderColor:'#00d67a',backgroundColor:'transparent',pointBackgroundColor:'#00d67a',yAxisID:'y2'}]},options:{responsive:true,maintainAspectRatio:false,plugins:{legend:{labels:{color:lc(),font:{size:11}}}},scales:{y:{grid:{color:gc()},ticks:{color:lc()},max:100,title:{display:true,text:'Green Score',color:lc(),font:{size:10}}},y2:{position:'right',grid:{drawOnChartArea:false},ticks:{color:lc()},title:{display:true,text:'CO₂ kg',color:lc(),font:{size:10}}}}}});
}

/* ── AI TOKEN CALC ── */
const MODELS=[
  {name:'GPT-4 Turbo',info:'128k ctx · 0.0003 kWh/1k',kwh:.0003,cpt:.01},
  {name:'GPT-3.5',info:'16k ctx · 0.00005 kWh/1k',kwh:.00005,cpt:.001},
  {name:'Claude 3 Opus',info:'200k ctx · 0.00025 kWh/1k',kwh:.00025,cpt:.015},
  {name:'Claude 3.5 Sonnet',info:'200k ctx · 0.00008 kWh/1k',kwh:.00008,cpt:.003},
  {name:'Llama 3 70B',info:'Self-hosted · 0.0002 kWh/1k',kwh:.0002,cpt:.0009},
  {name:'Mistral 7B',info:'Efficient · 0.00003 kWh/1k',kwh:.00003,cpt:.0002}
];
let selModel=MODELS[0],aiChart;
function buildModelBtns(){
  document.getElementById('model-btns').innerHTML=MODELS.map((m,i)=>`<button class="mbtn${i===0?' active':''}" onclick="selMod(${i},this)"><div class="mn">${m.name}</div><div class="mi">${m.info}</div></button>`).join('');
}
function selMod(i,el){selModel=MODELS[i];document.querySelectorAll('.mbtn').forEach(b=>b.classList.remove('active'));el.classList.add('active');recalcAI();}
function fmt(n){return n>=1e9?(n/1e9).toFixed(2)+'B':n>=1e6?(n/1e6).toFixed(2)+'M':n>=1000?(n/1000).toFixed(1)+'k':n;}
function syncAI(key,el){
  const v=+el.value;
  el.style.setProperty('--pct',((v-+el.min)/(+el.max-+el.min)*100).toFixed(1)+'%');
  document.getElementById('v-'+key).textContent=key==='tpr'?fmt(v):key==='rpd'?fmt(v):v;
  recalcAI();
}
function recalcAI(){
  const tpr=+document.getElementById('r-tpr').value,rpd=+document.getElementById('r-rpd').value,days=+document.getElementById('r-days').value,prov=document.getElementById('ai-prov').value;
  const tot=tpr*rpd*days,ktok=tot/1000,kwh=ktok*selModel.kwh,co2kwh=P[prov].co2,co2=kwh*co2kwh,cost=ktok*selModel.cpt;
  document.getElementById('ai-energy').textContent=kwh>=1000?(kwh/1000).toFixed(1)+'k':kwh.toFixed(2);
  document.getElementById('ai-co2').textContent=co2>=1000?(co2/1000).toFixed(2)+'t':co2.toFixed(2);
  document.getElementById('ai-tokens').textContent=(tot/1e6).toFixed(2);
  document.getElementById('ai-cost').textContent='$'+(cost>=1000?(cost/1000).toFixed(1)+'k':cost.toFixed(2));
  document.getElementById('ai-breakdown').innerHTML=[['Daily Tokens',fmt(tpr*rpd)],['Monthly Tokens',fmt(tot)],['Energy/1k Tokens',(selModel.kwh*1000).toFixed(4)+' Wh'],['Total Energy',kwh.toFixed(3)+' kWh'],['CO₂ Factor ('+prov.toUpperCase()+')',co2kwh+' kg/kWh'],['Total CO₂',co2.toFixed(3)+' kg'],['Estimated Cost','$'+cost.toFixed(3)+'/mo']].map(([l,v])=>`<div class="erow"><span class="erow-l">${l}</span><span class="erow-v">${v}</span></div>`).join('');
  const tips=[];
  if(selModel.kwh>.0002)tips.push('⚡ <strong>Switch to a lighter model</strong> — Mistral 7B or GPT-3.5 use 6-10× less energy with comparable quality for most tasks.');
  if(tpr>2000)tips.push('✂️ <strong>Reduce prompt length</strong> — Focused prompts save 30-50% tokens. Use system prompts to pre-load context instead of repeating it each request.');
  if(rpd>10000)tips.push('🔄 <strong>Implement response caching</strong> — Even a 20% cache hit rate dramatically reduces inference costs and energy.');
  if(prov!=='gcp')tips.push('🌱 <strong>Consider GCP for greener inference</strong> — GCP emits only 0.16 kg CO₂/kWh vs AWS 0.38 kg — a 58% reduction for the same workload.');
  tips.push('🕒 <strong>Batch non-urgent requests</strong> — Process off-peak when grid energy is greener and spot pricing is cheaper.');
  document.getElementById('ai-tips').innerHTML=tips.map(t=>`<div class="tip"><p>${t}</p></div>`).join('');

  const co2s=['aws','gcp','azure'].map(k=>(kwh*P[k].co2).toFixed(3));
  if(aiChart)aiChart.destroy();
  aiChart=new Chart(document.getElementById('chartAI'),{type:'bar',data:{labels:['AWS','GCP','Azure'],datasets:[{label:'CO₂ kg/month',data:co2s,backgroundColor:['#ff990077','#4285f477','#008ad777'],borderColor:['#ff9900','#4285f4','#008ad7'],borderWidth:1,borderRadius:4}]},options:{responsive:true,maintainAspectRatio:false,plugins:{legend:{labels:{color:lc(),font:{size:11}}}},scales:{x:{grid:{color:gc()},ticks:{color:lc()}},y:{grid:{color:gc()},ticks:{color:lc()}}}}});
}

/* ── COMPARE PAGE ── */
const CMP=[
  {s:'Pricing'},{f:'Free Tier',a:'12 months',g:'Always free',z:'12 months'},
  {f:'Compute $/vCPU/hr',a:'$0.046',g:'$0.043',z:'$0.050'},
  {f:'Storage $/GB/mo',a:'$0.023',g:'$0.020',z:'$0.018'},
  {f:'Egress Fees',a:'High',g:'Low',z:'Medium'},
  {f:'Spot Instances',a:'✓ Spot',g:'✓ Preemptible',z:'✓ Spot'},
  {s:'Scalability'},{f:'Global Regions',a:'31',g:'40',z:'60+'},
  {f:'Edge Locations',a:'450+',g:'187',z:'175'},
  {f:'Container (K8s)',a:'EKS ✓',g:'GKE ✓ (creator)',z:'AKS ✓'},
  {f:'Serverless',a:'Lambda',g:'Cloud Run',z:'Functions'},
  {f:'Auto-Scaling',a:'✓ Mature',g:'✓ Mature',z:'✓ Mature'},
  {s:'Performance'},{f:'Network Backbone',a:'AWS Global',g:'Private fibre',z:'Azure WAN'},
  {f:'Uptime SLA',a:'99.99%',g:'99.99%',z:'99.99%'},
  {f:'Cold Start (Serverless)',a:'~200ms',g:'~100ms',z:'~200ms'},
  {f:'GPU/TPU Available',a:'Excellent',g:'Best (TPU)',z:'Excellent'},
  {s:'Sustainability'},{f:'Green Score',a:'65/100',g:'91/100',z:'78/100'},
  {f:'Renewable Energy Mix',a:'~65%',g:'~97%',z:'~80%'},
  {f:'Carbon Commitment',a:'Net zero 2040',g:'Carbon-free 2030',z:'Carbon -ve 2030'},
  {f:'CO₂ per kWh',a:'0.38 kg',g:'0.16 kg ✓',z:'0.29 kg'},
  {s:'Enterprise & AI'},{f:'AI/ML Platform',a:'SageMaker',g:'Vertex AI',z:'Azure AI'},
  {f:'Managed Database',a:'Aurora, DynamoDB',g:'Spanner, BigQuery',z:'Cosmos, SQL DB'},
  {f:'Compliance',a:'Excellent',g:'Good',z:'Excellent'},
  {f:'Enterprise Support',a:'★★★★★',g:'★★★★☆',z:'★★★★★'},
];
let radarChart,scatterChart;
function buildCompare(){
  document.getElementById('cmp-body').innerHTML=CMP.map(r=>r.s?`<tr class="srow"><td colspan="4">${r.s}</td></tr>`:`<tr><td>${r.f}</td><td>${r.a}</td><td>${r.g}</td><td>${r.z}</td></tr>`).join('');
  document.getElementById('cmp-tiles').innerHTML=[
    {k:'aws',tag:'Most Mature',txt:'Best for enterprises with existing AWS investment. Largest ecosystem, most services, and the platform powering Amazon.com — ideal for high-scale e-commerce.'},
    {k:'gcp',tag:'Greenest',txt:'Best for AI/ML and sustainable workloads. Lowest carbon footprint in the industry. Excellent for data-heavy startups and ESG-conscious organisations.'},
    {k:'azure',tag:'Most Global',txt:'Best for Microsoft-centric enterprises. 60+ regions, deep Active Directory integration, and top compliance coverage for regulated industries.'}
  ].map(t=>`<div class="card"><div class="stat-provider mb8"><div class="provider-dot" style="background:${P[t.k].color}"></div><div class="provider-name" style="color:${P[t.k].color}">${t.k.toUpperCase()}</div><span class="best-tag" style="background:${P[t.k].color}22;color:${P[t.k].color};border:1px solid ${P[t.k].color}44;margin-left:auto">${t.tag}</span></div><p style="font-size:.82rem;color:var(--text-sub);line-height:1.65">${t.txt}</p></div>`).join('');
  document.getElementById('use-cases').innerHTML=[
    {icon:'🛒',title:'E-Commerce Platform',rec:'aws',reason:'AWS offers the most battle-tested CDN (CloudFront), best-in-class auto-scaling databases (DynamoDB, Aurora), and proven infrastructure at Amazon.com scale.'},
    {icon:'🤖',title:'AI / ML Workloads',rec:'gcp',reason:'GCP Vertex AI and custom TPUs deliver the best performance-per-dollar for training and inference. Google\'s carbon-free commitment makes it the most sustainable choice.'},
    {icon:'🏢',title:'Enterprise & Regulated',rec:'azure',reason:'Azure\'s 60+ regions, Active Directory integration, and compliance breadth (SOC, ISO, HIPAA) make it the clear choice for regulated enterprises in the Microsoft ecosystem.'},
    {icon:'🌱',title:'Sustainable Computing',rec:'gcp',reason:'With a 91/100 green score and only 0.16 kg CO₂/kWh — vs 0.38 for AWS — GCP is the only provider committed to 24/7 carbon-free energy by 2030.'}
  ].map(c=>`<div class="rec-banner"><div class="rec-icon">${c.icon}</div><div><div style="display:flex;align-items:center;flex-wrap:wrap;gap:4px;margin-bottom:8px"><strong style="font-size:.88rem">${c.title}</strong><span class="rec-chip" style="color:${P[c.rec].color};border-color:${P[c.rec].color}55;background:${P[c.rec].color}11">Recommended: ${c.rec.toUpperCase()}</span></div><p style="font-size:.82rem;color:var(--text-sub);line-height:1.65">${c.reason}</p></div></div>`).join('');
  buildCompareCharts();
}
function buildCompareCharts(){
  if(radarChart)radarChart.destroy();
  radarChart=new Chart(document.getElementById('chartRadar'),{type:'radar',data:{labels:['Pricing','Scalability','Performance','Sustainability','Support','AI/ML'],datasets:[{label:'AWS',data:[72,88,85,65,90,78],borderColor:'#ff9900',backgroundColor:'#ff990018',pointBackgroundColor:'#ff9900'},{label:'GCP',data:[80,86,90,91,78,95],borderColor:'#4285f4',backgroundColor:'#4285f418',pointBackgroundColor:'#4285f4'},{label:'Azure',data:[68,92,82,78,92,80],borderColor:'#008ad7',backgroundColor:'#008ad718',pointBackgroundColor:'#008ad7'}]},options:{responsive:true,maintainAspectRatio:false,plugins:{legend:{labels:{color:lc(),font:{size:11}}}},scales:{r:{grid:{color:gc()},ticks:{color:lc(),backdropColor:'transparent',font:{size:10}},pointLabels:{color:lc(),font:{size:11}}}}}});
  if(scatterChart)scatterChart.destroy();
  scatterChart=new Chart(document.getElementById('chartScatter'),{type:'scatter',data:{datasets:[{label:'AWS',data:[{x:88,y:85}],backgroundColor:'#ff9900',pointRadius:14,pointHoverRadius:17},{label:'GCP',data:[{x:86,y:90}],backgroundColor:'#4285f4',pointRadius:14,pointHoverRadius:17},{label:'Azure',data:[{x:92,y:82}],backgroundColor:'#008ad7',pointRadius:14,pointHoverRadius:17}]},options:{responsive:true,maintainAspectRatio:false,plugins:{legend:{labels:{color:lc(),font:{size:11}}},tooltip:{callbacks:{label:d=>`${d.dataset.label} — Scalability:${d.parsed.x}, Perf:${d.parsed.y}`}}},scales:{x:{title:{display:true,text:'Scalability Index',color:lc()},grid:{color:gc()},ticks:{color:lc()},min:82,max:96},y:{title:{display:true,text:'Performance Index',color:lc()},grid:{color:gc()},ticks:{color:lc()},min:80,max:94}}}});
}
function rebuildAllCharts(){recalc();recalcAI();buildCompareCharts();}

/* ── INIT ── */
buildModelBtns();recalc();recalcAI();buildCompare();
