import type {Article} from './news';
import {managerIds} from './event-identity';
// Resolve a named fund first; only unique contiguous aliases inherit its identity.
// Growth since January is secondary context, not the measurement period of AUM.
export function aumEventKeys(articles:Article[]){
 const compact=(s:string)=>s.normalize('NFKC').replace(/[\s‘’'“”]/g,'').toUpperCase();
 const rows=articles.flatMap(a=>{
  const t=compact(a.title);
  const evidence=t+(a.summaryKind==='summary'?compact(a.summary||''):'');
  if(/합산|시장점유|ETF[0-9]+종|[0-9]+종.*순자산/.test(evidence))return [];
  if(!/순자산/.test(t)||!/ETF/.test(t)||/청산|상장폐지|거래정지|정책|총보수|분배금|순매수|순유입|순매도|순유출|목표|전망|예상|비교|레버리지|인버스|국채|회사채|채권|머니마켓|달러|USD|유로|정정|재돌파/.test(t))return [];
  const m=t.match(/순자산[^0-9]{0,20}([\d,]+(?:\.\d+)?)(천)?(조|억)(?:원)?/);
  if(!m)return [];
  const amount=Number(m[1].replace(/,/g,''))*(m[2]?1000:1)*(m[3]==='조'?10000:1);
  const name=t.match(/(ACE|TIGER|KODEX|RISE|SOL|PLUS|HANARO|KIWOOM)([가-힣A-Z0-9&+()-]+?)(?:ETF|(?=순자산))/)?.[0]?.replace(/ETF$/,'')||'';
  const alias=t.replace(/\[[^\]]*\]/g,'').replace(/미래에셋(?:자산)?운용|미래에셋|삼성(?:자산)?운용|한국투자신탁운용|한투운용|KB(?:자산)?운용/g,'').match(/([가-힣A-Z0-9&+()-]{4,})ETF/)?.[1]||'';
  const managers=managerIds(a.title);
  const date=t.match(/(\d{1,2}월\d{1,2}일)(?:기준|현재)/)?.[1]||'';
  return [{a,t,name,alias,amount,issuer:managers.length===1?managers[0]:'',date}];
 });
 const keys=new Map<string,string>();
 for(const x of rows){
  const candidates=rows.filter(y=>y.name&&Math.abs(Date.parse(x.a.published)-Date.parse(y.a.published))<=36*3600000&&x.amount===y.amount&&(!x.issuer||!y.issuer||x.issuer===y.issuer)&&(!x.date||!y.date||x.date===y.date)&&
   (x.name?x.name===y.name:x.alias.length>=4&&y.name.includes(x.alias)));
  const names=[...new Set(candidates.map(y=>y.name))];
  if(names.length===1)keys.set(x.a.id,'aum:'+names[0]+':'+x.amount);
 }
 return keys;
}
