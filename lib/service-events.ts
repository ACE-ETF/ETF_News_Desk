import type {Article} from './news';

const places:[RegExp,string][]=[
 [/영국|런던|英|\bUK\b|United Kingdom|London/i,'UK'],
 [/미국|뉴욕|美|\bUS\b|United States|New York/i,'US'],
 [/홍콩|Hong Kong/i,'HK'],[/일본|도쿄|Japan|Tokyo/i,'JP'],
 [/유럽|Europe/i,'EU'],[/싱가포르|Singapore/i,'SG'],
];
function regions(text:string){
 const found=places.filter(([re])=>re.test(text)).map(([,id])=>id);
 // A country-specific ETF rollout may also mention the parent's broader
 // European trading business. That context is not a second ETF service venue.
 if(found.includes('EU')&&found.length>1&&/유럽\s*(?:트레이딩|사업)/.test(text)&&!/유럽.{0,12}(?:ETF|유동성|시장\s*조성)/i.test(text))return found.filter(id=>id!=='EU');
 return found;
}
const liquidity=/유동성\s*(?:공급|제공)|시장\s*조성|실시간\s*호가|호가\s*(?:제시|제공|공급)|market[ -]?mak|liquidity/i;
const retail=/리테일|개인\s*(?:투자자)?|retail/i;
const entry=/진출|합류|시작|개시|본격|확대|나서|거래망|entry|join|launch|expand/i;
const brokers=(text:string)=>[...new Set([...text.normalize('NFKC').matchAll(/([가-힣A-Z]{2,12})(?:증권|證)/g)].map(m=>m[1]))];
export function isEtfServiceReport(a:Pick<Article,'title'> & Partial<Pick<Article,'summary'|'summaryKind'>>){
 const text=a.title+' '+(a.summaryKind==='summary'?a.summary||'':'');
 return /ETF|상장지수펀드/i.test(text)&&(regions(text).length>0||/해외\s*(?:법인|자회사|거래소|시장)/.test(text))&&(liquidity.test(text)||retail.test(text)&&entry.test(text));
}
function details(a:Article){
 const title=a.title.normalize('NFKC'),text=title+' '+(a.summaryKind==='summary'?a.summary||'':'');
 const location=regions(text),names=brokers(title);
 const personal=retail.test(text),institution=/기관\s*(?:투자자)?|institutional/i.test(text);
 const audience=personal&&institution&&!/기관.{0,8}(?:넘어|에서|중심)/.test(text)?'mixed':personal?'retail':institution?'institutional':'';
 const kind=/매매\s*지원|거래\s*지원|중개\s*서비스|brokerage/i.test(text)?'brokerage':liquidity.test(text)?'liquidity':'';
 const phase=/중단|종료|철수|탈퇴|suspend|withdraw/i.test(title)?'stop':/재개|재시작|resume/i.test(title)?'resume':/검토|추진|계획|예정|consider|plan/i.test(title)?'planned':'active';
 const entity=text.match(/\b([A-Z]{2,8})\s+(UK|US|HK)\b/)?.[0]?.replace(/\s+/g,'')||'';
 const network=text.match(/\b([A-Za-z][A-Za-z0-9.-]+)\s+RSP(?:\s*(?:network|네트워크))?/i)?.[1]?.toUpperCase()||'';
 const day=text.match(/(?:(\d{1,2})월\s*)?(\d{1,2})일\s*(?:발표|개시|시작|합류)/);
 const reference=day?a.date.slice(0,4)+'-'+(day[1]||a.date.slice(5,7)).padStart(2,'0')+'-'+day[2].padStart(2,'0'):'';
 return {a,title,text,location,names,audience,kind,phase,entity,network,reference};
}

// Foreign ETF trading/service venues take precedence over the nationality of
// the broker reporting the news. Domestic-listed fund evidence is checked by
// marketScope before using this operation-level evidence.
export function foreignEtfServiceScope(text:string):'overseas'|'mixed'|undefined{
 if(!/ETF|상장지수펀드/i.test(text)||!regions(text).length&&!/해외\s*(?:법인|자회사|거래소|시장)/.test(text))return;
 const operation=liquidity.test(text)||retail.test(text)&&entry.test(text)||/ETF\s*(?:거래망|시장)|(?:현지|해외).{0,15}ETF/i.test(text);
 if(!operation)return;
 return /국내\s*(?:상장\s*)?ETF|한국거래소|\bKRX\b/i.test(text)?'mixed':'overseas';
}

// These events have a business operator, audience, venue and service rather
// than a fund name. Missing details resolve only to one nearby service event.
export function serviceEventKeys(articles:Article[]):Map<string,string>{
 const all=articles.map(details);
 const rows=all.filter(r=>/ETF|상장지수펀드/i.test(r.title)&&(r.location.length===1||!r.location.length&&/해외|현지/.test(r.title))
  &&(r.kind||retail.test(r.text)&&entry.test(r.title))
  &&!/칼럼|오피니언|기고|인터뷰|전망|분석|비교|정조준|제재|조사|정정|수수료|보수|신규\s*상장|ETF\s*출시/.test(r.title));
 const roots=[...new Set(rows.flatMap(r=>r.names))];
 const identified=rows.flatMap(r=>{
  if(r.names.length>1)return [];
  if(!r.names.length&&/(?:자산|신탁)운용|(?:미래에셋|삼성|한국투자|한투|키움|신한|한화|우리|KB)\s*운용/.test(r.title))return [];
  const names=r.names.length?r.names:roots.filter(name=>r.title.includes(name));
  return names.length===1?[{...r,operator:names[0]}]:[];
 });
 const anchors=identified.filter(r=>r.kind&&r.location.length===1);
 const keys=new Map<string,string>();
 for(const row of identified){
  const peers=anchors.filter(p=>p.operator===row.operator&&(!row.location.length||p.location[0]===row.location[0])&&p.phase===row.phase&&(!row.reference||!p.reference||p.reference===row.reference)
   &&Math.abs(Date.parse(p.a.published)-Date.parse(row.a.published))<=18*3600000
   &&(!row.kind||row.kind===p.kind)&&(!row.audience||!p.audience||row.audience===p.audience)
   &&(!row.entity||!p.entity||row.entity===p.entity)&&(!row.network||!p.network||row.network===p.network));
  const inherit=(field:'kind'|'audience'|'entity'|'network')=>{
   if(row[field])return row[field];
   const values=[...new Set(peers.map(p=>p[field]).filter(Boolean))];return values.length===1?values[0]:values.length>1?null:'';
  };
  const kind=inherit('kind'),audience=inherit('audience'),entity=inherit('entity'),network=inherit('network');
  const locations=[...new Set(peers.map(p=>p.location[0]))];
  if(!row.location.length&&locations.length!==1)continue;
  const references=[...new Set(peers.map(p=>p.reference).filter(Boolean))];
  if(!row.reference&&references.length>1)continue;
  const reference=row.reference||references[0]||peers.map(p=>p.a.date).sort()[0];
  if(!peers.length||!kind||audience===null||entity===null||network===null)continue;
  // A generic venue without either a known audience or a specific network is
  // insufficient to identify a single rollout by this operator.
  if(!audience&&!network)continue;
  keys.set(row.a.id,['etf-service',row.operator,row.location[0]||locations[0],kind,audience||'unspecified',entity||'branch-unspecified',network||'network-unspecified',row.phase,reference].join(':'));
 }
 return keys;
}
