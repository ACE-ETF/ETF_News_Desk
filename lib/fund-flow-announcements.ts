import {managerIds,managerRules} from './event-identity';
import type {Article} from './news';

const issuers: [RegExp,string][] = [
 [/삼성(?:자산)?운용|KODEX/i,'KODEX'], [/미래에셋(?:자산)?운용|TIGER/i,'TIGER'],
 [/한국투자(?:신탁)?운용|한투운용|\bACE\b/i,'ACE'], [/KB(?:자산)?운용|RISE/i,'RISE'],
 [/신한(?:자산)?운용|\bSOL\b/i,'SOL'], [/한화(?:자산)?운용|\bPLUS\b/i,'PLUS'],
 [/NH아문디|HANARO/i,'HANARO'], [/키움(?:투자)?(?:자산)?운용|KIWOOM/i,'KIWOOM'],
];
const compact=(s:string)=>s.normalize('NFKC').replace(/[\s'"‘’“”]/g,'').toUpperCase();
// Resolve recurring announcement aliases across the full batch before choosing
// representatives. An abbreviated product/period joins only one compatible event.
function domesticMilestoneKeys(articles:Article[]):Map<string,string>{
 const records=articles.flatMap(a=>{
  const t=compact(a.title).replace(/美/g,'미국');
  const names=managerIds(a.title);
  if(names.length!==1||!/ETF|상장지수펀드/.test(t)||/비교|전망|목표|예상|순매도|순유출|출시|상장폐지|청산/.test(t))return [];
  const cash=/머니마켓(?:액티브)?ETF/.test(t);
  const indexPair=/미국대표지수(?:투자)?(?:[A-Z]+)?ETF2종|미국대표지수[A-Z]*2종|미국S&P500.*(?:미국)?나스닥100.*ETF/.test(t);
  if(!cash&&!indexPair)return [];
  if(indexPair&&/ETF(?:등)?[3-9]종/.test(t))return [];
  // Structured, hedged and multi-asset products are distinct identities.
  const modifiers=['채권혼합','커버드콜','레버리지','인버스','플러스','합성','(H)','(UH)','패시브',...(cash?['미국','중국','일본','글로벌','달러','엔화','유로','환헤지','환노출','초단기']:[])].filter(x=>t.includes(x));
  const metric=t.match(/(개인(?:누적)?순매수|순매수|순유입|자금유입|순자산(?:총액|규모)?|운용자산)(?:은|이|가|약|합산|누적|올해|연초이후|다시)*?(\d[\d,]*(?:\.\d+)?)(천|만)?(조|억)(?:(\d[\d,]*)억)?(원|달러|USD|弗|유로|EUR|위안|CNY)?/);
  if(!metric)return [];
  const kind=/순자산|운용자산/.test(metric[1])?'aum':/개인/.test(metric[1])?'personal-buy':/순매수/.test(metric[1])?'net-buy':'net-inflow';
  if(cash&&kind!=='aum')return [];
  const amount=Number(metric[2].replace(/,/g,''))*(metric[3]==='천'?1000:metric[3]==='만'?10000:1)*(metric[4]==='조'?1e12:1e8)+Number((metric[5]||'0').replace(/,/g,''))*1e8;
  if(!Number.isFinite(amount)||amount<=0)return [];
  const tail=t.slice((metric.index||0)+metric[0].length);
  const threshold=/^(?:을|를)?(?:돌파|다시넘|넘|상회|초과)/.test(tail);
  // Periods after the main metric can describe a secondary change (e.g. AUM
  // 4 trillion, +1 trillion in three months), not the primary observation.
  const prefix=t.slice(0,(metric.index||0)+metric[1].length);
  const horizon=kind==='aum'?'snapshot':/연초|올해|올들어/.test(prefix)?'ytd':/하루|일간|당일|전일/.test(prefix)?'daily':prefix.match(/(?:최근)?(\d+)(개월|년|주|일)간?/)?.[0]||'';
  const reference=t.match(/(?:20\d{2}년)?\d{1,2}월\d{1,2}일(?:기준|현재)|\d{1,2}월말/)?.[0]||'';
  const currency=/달러|USD|弗/.test(metric[6]||'')?'USD':/유로|EUR/.test(metric[6]||'')?'EUR':/위안|CNY/.test(metric[6]||'')?'CNY':'KRW';
  const ranks=[...t.matchAll(/(머니마켓ETF|동종ETF|전체ETF)(?:중)?(\d+)위/g)].map(m=>[m[1],m[2]]);
  const confirmed=a.summaryKind==='summary'?metrics(compact(a.summary||'')).filter(m=>m.kind===(kind==='aum'?'aum':'inflow')&&m.currency==='KRW').map(m=>m.value):[];
  return [{a,family:[names[0],cash?'money-market':'us-index-pair',...modifiers,kind,currency].join(':'),amount,threshold,horizon,reference,confirmed,ranks}];
 });
 const keys=new Map<string,string>();
 for(const r of records){
  const nearby=records.filter(s=>s.family===r.family&&s.a.date===r.a.date&&Math.abs(Date.parse(s.a.published)-Date.parse(r.a.published))<=18*3600000);
  // A rounded threshold must resolve to one exact observation. Never let it
  // bridge two different precise amounts just because both exceed the threshold.
  const compatible=nearby.filter(s=>s.amount===r.amount||r.threshold&&r.confirmed.includes(s.amount)&&s.amount>=r.amount&&s.amount<r.amount*1.05||s.threshold&&s.confirmed.includes(r.amount)&&r.amount>=s.amount&&r.amount<s.amount*1.05);
  if(compatible.length<2||!compatible.some(s=>s.threshold))continue;
  const exact=[...new Set(compatible.filter(s=>!s.threshold).map(s=>s.amount))];
  const amount=exact.length===1?exact[0]:r.amount;
  const periods=[...new Set(compatible.map(s=>s.horizon).filter(Boolean))];
  const references=[...new Set(compatible.map(s=>s.reference).filter(Boolean))];
  const conflictingRanks=compatible.some(s=>s.ranks.some(([scope,rank])=>compatible.some(p=>p.ranks.some(([other,value])=>scope===other&&rank!==value))));
  const ambiguous=conflictingRanks||exact.length>1&&r.threshold||!r.horizon&&periods.length>1||!r.reference&&references.length>1;
  const horizon=r.horizon||(periods.length===1?periods[0]:'unspecified');
  const reference=r.reference||(references.length===1?references[0]:'');
  keys.set(r.a.id,ambiguous?'milestone-unresolved:'+r.a.id:['domestic-milestone',r.a.date,r.family,amount,horizon,reference].join(':'));
 }
 return keys;
}
const productPattern=/(KODEX|TIGER|ACE|RISE|SOL|PLUS|HANARO|KIWOOM)([가-힣A-Z0-9&+().·%/-]{1,80}?커버드콜(?:액티브)?(?:\([A-Z]+\))?)/g;
const period=(s:string)=>/하루|일간|당일|일일|전일|어제/.test(s)?'daily':/최근한달|1개월|한달|월간/.test(s)?'month':/연초|올해|올들어/.test(s)?'ytd':'';
type Metric={kind:string;value:number;unit:number;threshold:boolean;period:string;currency:string};
function metrics(text:string):Metric[]{
 const out:Metric[]=[];
 for(const m of text.matchAll(/(\d[\d,]*(?:\.\d+)?)\s*(천)?\s*(조|억)(?:\s*(\d[\d,]*)\s*억)?/g)){
  const before=text.slice(0,m.index),clause=before.split(/[,。!?…]/).at(-1)||'';
  const labels=[...before.matchAll(/개인(?:누적)?(?:순매수|매수|자금)|누적순매수|순매수|자금유입|유입|순자산|운용자산/g)];
  const label=labels.at(-1)?.[0];if(!label)continue;
  const kind=/순자산|운용자산/.test(label)?'aum':'inflow';
  const unit=(m[2]?1000:1)*(m[3]==='조'?1e12:1e8);
  const value=Number(m[1].replace(/,/g,''))*unit+Number((m[4]||'0').replace(/,/g,''))*1e8;
  const tail=text.slice((m.index||0)+m[0].length);
  const currency=/^(?:달러|USD|弗)/.test(tail)?'USD':'KRW';
  out.push({kind,value,unit:m[4]?1e8:unit,threshold:/^(?:원)?(?:을|를)?(?:돌파|넘|상회|초과)/.test(tail),period:period(clause)||period(before),currency});
 }
 return out;
}
// One verified body can connect the exact fund, cumulative personal buying and
// AUM in the same announcement. A generic title joins only one compatible anchor;
// a shared issuer/theme alone is never enough to infer a product or an amount.
export function fundFlowAnnouncementKeys(articles:Article[]):Map<string,string>{
 const mixedKeys=mixedIndexFlowKeys(articles);
 const records=articles.flatMap(a=>{
  const title=compact(a.title),names=issuers.filter(([r])=>r.test(a.title)).map(([,name])=>name);
  if(names.length!==1||!/ETF|상장지수펀드/i.test(title)||!/커버드콜/.test(title))return [];
  if(/순매도|순유출|자금유출|상장폐지|청산|거래정지|신규상장|출시|보수|수수료|목표|예상|전망|비교|경쟁|도전장|증권톡톡|이모저모/.test(title))return [];
  if(!/순매수|개인.*(?:매수|자금)|순자산|운용자산/.test(title))return [];
  const body=a.summaryKind==='summary'?compact(a.summary||''):'';
  const named=[...title.matchAll(productPattern)].map(m=>m[0]);
  const bodyNames=[...body.matchAll(productPattern)].map(m=>m[0]);
  return [{a,title,issuer:names[0],named:[...new Set(named)],bodyNames:[...new Set(bodyNames)],titleMetrics:metrics(title),bodyMetrics:metrics(body),period:period(title)}];
 });
 const anchors=records.filter(r=>r.bodyNames.length===1&&r.bodyNames[0].startsWith(r.issuer)&&r.bodyMetrics.some(m=>m.kind==='inflow'&&m.period==='ytd'&&m.currency==='KRW'));
 const keys=new Map<string,string>([...domesticMilestoneKeys(articles),...mixedKeys,...cashFundFlowKeys(articles),...firstDayFlowKeys(articles)]);
 for(const r of records){
  if(keys.get(r.a.id)?.startsWith('first-day-flow:'))continue;
  const candidates=anchors.filter(anchor=>{
   if(r.a.date!==anchor.a.date||r.issuer!==anchor.issuer||Math.abs(Date.parse(r.a.published)-Date.parse(anchor.a.published))>18*3600000)return false;
   if(r.period&&r.period!=='ytd')return false;
   const product=anchor.bodyNames[0];
   if(r.named.length&&r.named.some(n=>n!==product))return false;
   const features=['200','150','타겟','위클리','데일리','액티브','미국','나스닥','배당','레버리지','인버스'];
   if(features.some(f=>r.title.includes(f)&&!product.includes(f)))return false;
   // Even an abbreviated brand-prefixed name must agree (e.g. 200타겟위클리).
   const partial=r.title.match(new RegExp(r.issuer+'([가-힣A-Z0-9%]+?)(?:,|ETF|중|$)'))?.[1];
   if(partial&&partial!=='커버드콜'&&!product.includes(partial))return false;
   return r.titleMetrics.every(m=>m.currency==='KRW'&&(!m.period||m.period==='ytd'||m.kind==='aum')&&anchor.bodyMetrics.some(b=>b.kind===m.kind&&b.currency===m.currency&&(!m.period||m.kind==='aum'||b.period===m.period)&&(b.value===m.value||(m.threshold||m.unit===1e12&&Number.isInteger(m.value/m.unit))&&b.value>=m.value&&b.value<m.value*1.1)));
  });
  const signatures=[...new Set(candidates.map(a=>{
   const flow=a.bodyMetrics.find(m=>m.kind==='inflow'&&m.period==='ytd')!;
   return ['fund-flow',a.a.date,a.bodyNames[0],'ytd',flow.value].join(':');
  }))];
  if(signatures.length===1)keys.set(r.a.id,signatures[0]);
 }
 return keys;
}

export function isFirstDayFlowReport(a:Pick<Article,'title'>){
 const t=compact(a.title);
 return /상장첫날|상장당일|첫거래일|첫날/.test(t)&&/순매수|순매도|순유입|순유출|몰려/.test(t);
}

// Learn exact product names from this edition, then resolve brandless names and
// index-basket descriptions against that catalogue. The event is first-session
// trading, independently of the fund's earlier listing announcement or campaign.
function firstDayFlowKeys(articles:Article[]):Map<string,string>{
 const brands='KODEX|TIGER|ACE|RISE|SOL|PLUS|HANARO|KIWOOM';
 const normalize=(s:string)=>compact(s).replace(/美/g,'미국');
 const names=(s:string)=>[...new Set([...normalize(s).matchAll(new RegExp('('+brands+')([가-힣A-Z0-9&+().%/-]{2,75}?)(?=ETF|[，,;:])','g'))].map(m=>m[1]+m[2]))];
 const skeleton=(s:string)=>s.replace(new RegExp('^(?:'+brands+')'),'').replace(/액티브$/,'')
  .replace(/미국대표/g,'미국').replace(/(?:대표)?지수(\d+)종/g,'$1지수').replace(/(\d+)(?:개|대)지수/g,'$1지수');
 const catalogue=[...new Set(articles.flatMap(a=>[...names(a.title),...(a.summaryKind==='summary'?names(a.summary||''):[])]))];
 const rows=articles.flatMap(a=>{
  const t=normalize(a.title),managers=managerIds(a.title);
  if(managers.length!==1||!isFirstDayFlowReport(a)||!/ETF/.test(t))return [];
  if(/비교|전망|예상|목표|정정|취소|연기|순자산|거래대금|거래량|이모저모|금융권|칼럼|오피니언/.test(t))return [];
  const values=[...t.matchAll(/(\d[\d,]*(?:\.\d+)?)(천)?(조|억)(?:(\d[\d,]*)억)?(?:원)?/g)];
  if(values.length!==1)return [];
  const m=values[0],tail=t.slice((m.index||0)+m[0].length);
  if(/^(?:달러|USD|유로|EUR|위안)/.test(tail)||/\$/.test(t))return [];
  const value=Number(m[1].replace(/,/g,''))*(m[2]?1000:1)*(m[3]==='조'?1e12:1e8)+Number((m[4]||'0').replace(/,/g,''))*1e8;
  const actors=['개인','기관','외국인'].filter(v=>t.includes(v));if(actors.length>1)return [];
  const metrics=['순매수','순매도','순유입','순유출'].filter(v=>t.includes(v));if(metrics.length>1)return [];
  const metric=metrics[0]||'',investor=actors[0]||'';
  const explicit=t.match(/(?:(\d{1,2})월)?(\d{1,2})일(?:신규)?상장/);
  const reference=explicit?a.date.slice(0,4)+'-'+(explicit[1]||a.date.slice(5,7)).padStart(2,'0')+'-'+explicit[2].padStart(2,'0'):'';
  const named=names(a.title),description=skeleton(t);
  const quoted=[...a.title.matchAll(/['‘“"]([^'’”"]+)['’”"]/g)].map(m=>skeleton(normalize(m[1]).replace(/ETF$/,'')));
  const candidates=catalogue.filter(product=>{
   if(!product.startsWith(managers[0]))return false;
   if(named.length)return named.every(n=>n===product);
   const alias=skeleton(product);
   if(quoted.some(q=>/액티브|지수|TOP\d|반도체|채권|배당/.test(q)&&q!==alias))return false;
   return description.includes(alias);
  });
  return [{a,t,issuer:managers[0],value,metric,investor,reference,named,candidates}];
 });
 const anchors=rows.filter(r=>r.candidates.length===1&&r.metric);
 const keys=new Map<string,string>();
 for(const r of rows){
  const nearby=anchors.filter(p=>p.issuer===r.issuer&&p.value===r.value&&Math.abs(Date.parse(p.a.published)-Date.parse(r.a.published))<=18*3600000
   &&(!r.metric||r.metric===p.metric)&&(!r.investor||!p.investor||r.investor===p.investor)
   &&(!r.reference||!p.reference||r.reference===p.reference));
  let products=r.candidates;
  // A title without a product description can inherit one only when the exact
  // amount, first-day horizon and manager identify a single nearby product.
  const genericText=normalize(managerRules.filter(([,id])=>id===r.issuer).reduce((text,[pattern])=>text.replace(new RegExp(pattern.source,'gi'),''),r.a.title));
  const generic=/신규ETF|상장첫날/.test(r.t)&&!r.named.length
   &&!/[‘“'"]/.test(r.a.title)&&!/(?:미국|글로벌|한국|중국|일본|지수|반도체|채권|배당|로봇|레버리지|인버스)/.test(genericText);
  if(!products.length&&generic)products=[...new Set(nearby.map(p=>p.candidates[0]))];
  if(products.length!==1)continue;
  const peers=nearby.filter(p=>p.candidates[0]===products[0]);
  const metrics=[...new Set(peers.map(p=>p.metric))],investors=[...new Set(peers.map(p=>p.investor).filter(Boolean))],references=[...new Set(peers.map(p=>p.reference).filter(Boolean))];
  if(!peers.length||!r.metric&&metrics.length!==1||!r.investor&&investors.length>1||!r.reference&&references.length>1)continue;
  const metric=r.metric||metrics[0],investor=r.investor||(investors.length===1?investors[0]:'unspecified'),reference=r.reference||references[0]||peers.map(p=>p.a.date).sort()[0];
  keys.set(r.a.id,['first-day-flow',r.issuer,products[0],reference,'first-session',investor,metric,r.value,'KRW'].join(':'));
 }
 return keys;
}

// One cash-fund release can report monthly personal buying, AUM and ranks.
// Resolve those excerpts to the verified release, preserving metric/period
// conflicts instead of grouping every money-market story by its broad theme.
function cashFundFlowKeys(articles:Article[]):Map<string,string>{
 const names=(s:string)=>[...new Set([...s.matchAll(/(KODEX|TIGER|ACE|RISE|SOL|PLUS|HANARO|KIWOOM)((?:미국|달러)?머니마켓(?:액티브)?(?:\((?:H|UH)\))?)/g)].map(m=>m[0]))];
 const horizon=(s:string,date:string)=>{
  if(/하루|일간|당일|일일|전일|어제/.test(s))return 'daily';
  if(/최근한달|최근1개월|1개월|한달간|월간/.test(s))return 'rolling-month';
  if(/연초|올해|올들어/.test(s))return 'ytd:'+date.slice(0,4);
  const month=s.match(/(\d{1,2})월/)?.[1];
  return month||/이달|이번달|당월/.test(s)?'month:'+(s.match(/(\d{4})년/)?.[1]||date.slice(0,4))+'-'+(month||date.slice(5,7)).padStart(2,'0'):'';
 };
 const measures=(s:string)=>[...s.matchAll(/(\d[\d,]*(?:\.\d+)?)(천)?(조|억)(?:(\d[\d,]*)억)?/g)].flatMap(m=>{
  const before=s.slice(0,m.index),after=s.slice((m.index||0)+m[0].length);
  const label=[...before.matchAll(/순매수|개인(?:누적)?(?:매수|자금)|순유입|유입|순자산|운용자산/g)].at(-1)?.[0]
   ||after.match(/^(?:원)?(?:을|를)?(순매수|순유입|순자산)/)?.[1];
  if(!label)return [];
  const unit=(m[2]?1000:1)*(m[3]==='조'?1e12:1e8);
  const value=Number(m[1].replace(/,/g,''))*unit+Number((m[4]||'0').replace(/,/g,''))*1e8;
  const raw=(m[4]||m[1]).replace(/,/g,''),decimals=raw.split('.')[1]?.length||0;
  const step=Math.pow(10,(raw.replace('.','').match(/0*$/)?.[0].length||0)-decimals)*(m[4]?1e8:unit);
  return [{kind:/순자산|운용자산/.test(label)?'aum':'buy',value,step,
   currency:/^(?:원)?(?:달러|USD|유로|EUR|弗)/.test(after)?'foreign':'KRW',
   threshold:/^(?:원)?(?:을|를)?(?:돌파|넘|상회|초과)/.test(after),coarseAum:/순자산|운용자산/.test(label)&&!m[4]&&m[3]==='조'&&Number.isInteger(Number(m[1].replace(/,/g,'')))}];
 });
 const sameMeasure=(m:ReturnType<typeof measures>[number],b:ReturnType<typeof measures>[number])=>m.kind===b.kind&&m.currency===b.currency
  &&(m.value===b.value||(m.threshold||m.coarseAum)&&m.value<=b.value&&b.value<m.value+m.step);
 const ranks=(s:string)=>[...s.matchAll(/(전체ETF(?:중)?|(?:국내)?파킹형ETF(?:개인순매수)?)(\d+)위/g)].map(m=>[m[1].replace(/국내|중|개인순매수/g,''),Number(m[2])] as const)
  .concat(/파킹형ETF개인순매수선두/.test(s)?[['파킹형ETF',1] as const]:[]);
 const rows=articles.flatMap(a=>{
  const t=compact(a.title).replace(/美/g,'미국'),issuerNames=issuers.filter(([r])=>r.test(a.title)).map(([,name])=>name);
  if(issuerNames.length!==1||!/머니마켓|파킹형/.test(t))return [];
  if(/기관|외국인/.test(t)||/순유입|자금유입/.test(t)&&!/개인/.test(t))return [];
  if(/순매도|순유출|자금유출|상장폐지|청산|거래정지|신규상장|출시|보수|수수료|목표|예상|전망|비교|경쟁|도전장|증권톡톡|이모저모|투자의창|칼럼|오피니언|레버리지|인버스|커버드콜/.test(t))return [];
  if(!/순매수|개인.*(?:매수|자금)|순자산|운용자산|파킹형ETF(?:개인순매수)?(?:1위|선두)/.test(t))return [];
  const body=a.summaryKind==='summary'?compact(a.summary||''):'';
  return [{a,title:t,issuer:issuerNames[0],named:names(t),body,bodyNames:names(body),metrics:measures(t),horizon:horizon(t,a.date)}];
 });
 const anchors=rows.flatMap(r=>{
  const bodyMetrics=measures(r.body),h=horizon(r.body,r.a.date);
  return r.bodyNames.length===1&&r.bodyNames[0].startsWith(r.issuer)&&h&&bodyMetrics.some(m=>m.kind==='buy'&&m.currency==='KRW')
   ?[{...r,product:r.bodyNames[0],bodyMetrics,horizon:h}]:[];
 });
 const matches=(r:typeof rows[number],x:typeof anchors[number])=>{
  if(r.issuer!==x.issuer||r.a.date!==x.a.date||Math.abs(Date.parse(r.a.published)-Date.parse(x.a.published))>18*3600000)return false;
  if(r.horizon&&r.horizon!==x.horizon)return false;
  if(r.named.some(n=>n!==x.product&&n+'액티브'!==x.product))return false;
  if(['미국','달러','환헤지','(H)','(UH)'].some(f=>r.title.includes(f)&&!x.product.includes(f)))return false;
  const unbranded=r.title.match(/((?:미국|달러)?머니마켓(?:액티브)?(?:\((?:H|UH)\))?)/)?.[0];
  if(unbranded&&unbranded!==x.product.replace(new RegExp('^'+x.issuer),'')&&unbranded+'액티브'!==x.product.replace(new RegExp('^'+x.issuer),''))return false;
  const reference=r.title.match(/(\d{1,2})[월/](\d{1,2})일?기준/);
  if(reference&&Number(reference[1])+'-'+Number(reference[2])!==Number(x.a.date.slice(5,7))+'-'+Number(x.a.date.slice(8,10)))return false;
  return r.metrics.every(m=>x.bodyMetrics.some(b=>sameMeasure(m,b)));
 };
 const keys=new Map<string,string>();
 for(const r of rows){
  const candidates=anchors.filter(x=>{
   if(!matches(r,x))return false;
   // Rank-only copies require corroboration from a matching numerical report,
   // rather than inferring that two different ranking universes are equivalent.
   const verifiedRanks=ranks(x.body);
   const rankConflict=(t:string)=>ranks(t).some(([scope,rank])=>verifiedRanks.some(([s,n])=>s===scope&&n!==rank));
   if(rankConflict(r.title))return false;
   const knownRanks=[...verifiedRanks,...rows.filter(p=>p.named.includes(x.product)&&p.metrics.length&&matches(p,x)&&!rankConflict(p.title)).flatMap(p=>ranks(p.title))];
   const titleRanks=ranks(r.title);
   if(titleRanks.some(([scope,rank])=>!knownRanks.some(([s,n])=>scope===s&&rank===n)))return false;
   return r.metrics.length>0||r.named.includes(x.product)&&titleRanks.length>0;
  });
  const signatures=[...new Set(candidates.map(x=>['cash-fund-announcement',x.product,x.a.date,x.horizon,...x.bodyMetrics.map(m=>m.kind+':'+m.value).sort()].join(':')))];
  if(signatures.length===1)keys.set(r.a.id,signatures[0]);
 }
 return keys;
}

// Normalize the aggregate US equity-index/bond pair separately from a single
// S&P500 or Nasdaq fund. Missing periods resolve only to one nearby event.
function mixedIndexFlowKeys(articles:Article[]):Map<string,string>{
 const amount=(s:string)=>{
  const m=s.match(/(\d[\d,]*(?:\.\d+)?)\s*(조|억)(?:\s*(\d[\d,]*)\s*억)?/);
  if(!m)return undefined;
  const tail=s.slice((m.index||0)+m[0].length);
  if(/^\s*(?:달러|USD|유로|위안)/i.test(tail))return undefined;
  return Number(m[1].replace(/,/g,''))*(m[2]==='조'?1e12:1e8)+Number((m[3]||'0').replace(/,/g,''))*1e8;
 };
 const records=articles.flatMap(a=>{
  const title=compact(a.title).replace(/美/g,'미국');
  const names=issuers.filter(([r])=>r.test(a.title)).map(([,name])=>name);
  if(names.length!==1||!/ETF/.test(title)||!/미국/.test(title)||!/(?:채권|미국채)혼합(?:형)?/.test(title)||!/유입/.test(title))return [];
  if(/유출|순매수|개인|순자산|수익률|목표|예상|전망|비교|이모저모|증권톡톡|레버리지|인버스|커버드콜/.test(title))return [];
  const count=title.match(/ETF(?:에)?(\d+)종/)?.[1];
  if(count&&count!=='2')return [];
  if(!count&&!/미국(?:대표)?지수/.test(title))return [];
  if(/S&P|나스닥/.test(title)&&!(/S&P/.test(title)&&/나스닥/.test(title)))return [];
  const value=amount(title);if(value===undefined)return [];
  const horizon=period(title);if(horizon&&horizon!=='ytd')return [];
  const reference=(title.match(/\d{1,2}월\d{1,2}일(?:기준)?/)?.[0]||'');
  const body=a.summaryKind==='summary'?compact(a.summary||''):'';
  const exact=/2종/.test(body)&&/연초|올해/.test(body)&&/유입/.test(body)?amount(body):undefined;
  return [{a,issuer:names[0],value,horizon,reference,exact}];
 });
 const keys=new Map<string,string>();
 for(const r of records){
  const nearby=records.filter(x=>x.issuer===r.issuer&&x.a.date===r.a.date&&Math.abs(Date.parse(x.a.published)-Date.parse(r.a.published))<=18*3600000);
  const exactValues=[...new Set(nearby.filter(x=>x.exact!==undefined&&x.value===r.value).map(x=>x.exact!))];
  if(exactValues.length>1)continue;
  const canonical=exactValues[0]??r.value;
  const candidates=nearby.filter(x=>x.value===r.value||x.value===canonical||x.exact===canonical);
  const periods=new Set(candidates.map(x=>x.horizon).filter(Boolean));
  const references=new Set(candidates.map(x=>x.reference).filter(Boolean));
  if(!r.horizon&&periods.size!==1||!r.reference&&references.size>1)continue;
  keys.set(r.a.id,['mixed-index-flow',r.issuer,r.a.date,r.horizon||[...periods][0],canonical,r.reference||[...references][0]||''].join(':'));
 }
 return keys;
}

