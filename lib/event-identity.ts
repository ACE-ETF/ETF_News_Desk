import type {Article} from './news';

// Shared vocabulary and elapsed-time limits for every matching stage. Titles
// shown to readers are never rewritten; these copies are matching evidence only.
export const EVENT_HOURS={notice:24,product:18,launch:72,title:36,statement:12} as const;
export function withinEventHours(a:Article,b:Article,hours:number){
 const gap=Math.abs(Date.parse(a.published)-Date.parse(b.published));
 return Number.isFinite(gap)&&gap<=hours*3600000;
}
export const managerRules:[RegExp,string][]=[
 [/한국투자(?:신탁)?운용|한투운용|\bACE\b/i,'ACE'],
 [/미래에셋(?:자산)?운용|미래운용|미래에셋(?=[\s'‘“′,，])|\bTIGER\b/i,'TIGER'],
 [/삼성(?:자산)?운용|\bKODEX\b/i,'KODEX'],[/KB(?:자산)?운용|\bRISE\b/i,'RISE'],
 [/신한(?:자산)?운용|\bSOL\s*[가-힣]/i,'SOL'],[/한화(?:자산)?운용|\bPLUS\s*[가-힣]/i,'PLUS'],
 [/NH아문디|엔에이치아문디|\bHANARO\b/i,'HANARO'],
 [/키움(?:투자)?(?:자산)?운용|키움(?=\s|[,，])|\bKIWOOM\b/i,'KIWOOM'],
 [/우리(?:자산)?운용|\bWON\b/i,'WON'],[/타임폴리오(?:자산)?운용|\bTIMEFOLIO\b/i,'TIMEFOLIO'],
 [/BlackRock|iShares|블랙록/i,'BLACKROCK'],[/Vanguard|뱅가드/i,'VANGUARD'],
 [/VanEck|반에크/i,'VANECK'],[/Fidelity|피델리티/i,'FIDELITY'],[/State Street|SPDR/i,'STATESTREET'],
];
export const managerIds=(text:string)=>managerRules.filter(([r])=>r.test(text)).map(([,id])=>id).sort();
export function matchingText(text:string){
 return text.normalize('NFKC')
  .replace(/한국투자운용|한투운용/g,'한국투자신탁운용')
  .replace(/미래에셋운용|미래운용/g,'미래에셋자산운용')
  .replace(/삼성운용/g,'삼성자산운용').replace(/KB운용/gi,'KB자산운용')
  .replace(/신한운용/g,'신한자산운용').replace(/한화운용/g,'한화자산운용')
  .replace(/키움운용|키움자산운용/g,'키움투자자산운용').replace(/우리운용/g,'우리자산운용')
  .replace(/금감원/g,'금융감독원').replace(/금융위(?!원회|원장|기)/g,'금융위원회');
}
const matchingCache=new WeakMap<Article,{title:string;summary?:string;metadata:string;result:Article}>();
export function matchingArticle(a:Article):Article{
 const prior=matchingCache.get(a),metadata=[a.id,a.url,a.date,a.published,a.summaryKind].join('|');
 if(prior&&prior.title===a.title&&prior.summary===a.summary&&prior.metadata===metadata)return prior.result;
 const result={...a,title:matchingText(a.title),summary:a.summary?matchingText(a.summary):a.summary};
 matchingCache.set(a,{title:a.title,summary:a.summary,metadata,result});
 matchingCache.set(result,{title:result.title,summary:result.summary,metadata,result});
 return result;
}
export const compactEventText=(s:string)=>matchingText(s).replace(/美/g,'미국').replace(/[\s'"‘’“”]/g,'').toUpperCase();
export function differentPolicyActions(a:Article,b:Article){
 const action=(title:string)=>{
  const t=compactEventText(title);
  if(!/제재|과징금|징계|SANCTION/.test(t))return '';
  if(/취소|철회|무혐의/.test(t))return 'withdrawn';
  if(/확정|의결|결정|과징금|중징계/.test(t))return 'decided';
  if(/착수|절차|추진|조사|검토/.test(t))return 'proceedings';
  return '';
 };
 const x=action(a.title),y=action(b.title);return !!x&&!!y&&x!==y;
}
export function canonicalArticleUrl(value:string){
 try{
  const u=new URL(value);u.hash='';
  if(u.hostname==='news.google.com')u.pathname=u.pathname.replace('/rss/articles/','/articles/');
  for(const key of [...u.searchParams.keys()])if(/^utm_|^(?:fbclid|gclid|mc_cid|mc_eid)$/i.test(key)||u.hostname==='news.google.com'&&['oc','hl','gl','ceid'].includes(key))u.searchParams.delete(key);
  u.searchParams.sort();return u.toString();
 }catch{return value}
}

const brand='ACE|TIGER|KODEX|RISE|SOL|PLUS|HANARO|KIWOOM|TIMEFOLIO|KOACT|WON';
function product(text:string){
 const names=[...new Set([...compactEventText(text).matchAll(new RegExp('('+brand+')([가-힣A-Z0-9&+().%/−-]{2,75}?)ETF','g'))].map(m=>m[1]+m[2]))];
 if(names.length===1)return names[0];
 const ticker=text.match(/\(([A-Z]{2,5})\)/)?.[1];
 return !names.length&&ticker&&!['ETF','BTC','ETH','XRP','USD','AUM'].includes(ticker)?'ticker:'+ticker:'';
}
function horizon(text:string){
 const t=compactEventText(text);
 if(/상장첫날|상장당일|첫거래일|첫날/.test(t))return 'first-session';
 if(/하루|일간|당일|일일|전일|어제|DAILY/.test(t))return 'day';
 if(/연초|올해|올들어|YTD/.test(t))return 'ytd';
 const n=t.match(/(\d+)(개월|년|주간)/);if(n)return n[1]+n[2];
 const month=t.match(/(\d{1,2})월(?!\d{1,2}일)/);if(month)return 'month:'+Number(month[1]);
 if(/주간|WEEKLY/.test(t))return 'week';if(/월간|한달|MONTHLY/.test(t))return 'month';
 return '';
}
function reference(text:string){
 const t=compactEventText(text);
 return t.match(/20\d{2}-\d{2}-\d{2}/)?.[0]||t.match(/\d{1,2}월\d{1,2}일(?:기준|발표|상장|지급)/)?.[0]||'';
}
function extractFacts(a:Article){
 const t=compactEventText(a.title);
 const kinds=[
  [/순매수|개인.*유입/,'buy'],[/순매도|개인.*유출/,'sell'],[/순자산|운용자산/,'aum'],
  [/신규상장|출시|첫선|LAUNCH|DEBUT/,'launch'],
  [/분배|배당금|특별배당/,'payout'],[/보수|수수료|EXPENSERATIO|MANAGEMENTFEE/,'fee'],
  [/수익률|RETURNS?|PERFORMANCE/,'return'],[/청산|상장폐지|DELIST|LIQUIDAT/,'delist'],
  [/거래정지|TRADINGHALT/,'halt'],
 ] as [RegExp,string][];
 const present=kinds.filter(([r])=>r.test(t)).map(([,v])=>v);
 const kind=present.length===1?present[0]:'';
 const m=t.match(/(\d[\d,]*(?:\.\d+)?)(천)?(조|억)(?:(\d[\d,]*)억)?(?:원)?(?!달러|USD|유로)/);
 const value=m&&!/달러|USD|유로|\$/.test(t)?Number(m[1].replace(/,/g,''))*(m[2]?1000:1)*(m[3]==='조'?1e12:1e8)+Number((m[4]||'0').replace(/,/g,''))*1e8:undefined;
 const payout=t.match(/(?:분배금|배당금|좌당|주당)(?:은|이|는|약)*(\d[\d,]*)원/);
 const percent=t.match(/(-?\d+(?:\.\d+)?)%/);
 const measure=kind==='payout'&&payout?'won:'+Number(payout[1].replace(/,/g,'')):kind==='return'||kind==='fee'?percent?'percent:'+Number(percent[1]):'':value!==undefined?'krw:'+value:'';
 const rank=t.match(/(\d+)위/)?.[1]||'';
 const day=t.match(/(\d{1,2})일(?:분배금)?지급/)?.[1]||'';
 const action=/중단|미지급|SUSPEND/.test(t)?'suspend':/삭감|축소|CUT|REDUC/.test(t)?'cut':/정정|연기|취소|철회/.test(t)?'change':'';
 const named=product(a.title),checked=a.summaryKind==='summary'?product((a.summary||'').replace(/(\d{1,2}월|의|분배금|순자산|연초)/g,' ETF ')):'';
 const identity=named&&checked&&checked.startsWith(named)?checked:named;
 return {product:identity,kind,measure,rank,day,action,horizon:horizon(a.title),reference:reference(a.title)};
}
const factCache=new WeakMap<Article,{title:string;summary?:string;summaryKind?:string;value:ReturnType<typeof extractFacts>}>();
function facts(a:Article){
 const prior=factCache.get(a);
 if(prior&&prior.title===a.title&&prior.summary===a.summary&&prior.summaryKind===a.summaryKind)return prior.value;
 const value=extractFacts(a);factCache.set(a,{title:a.title,summary:a.summary,summaryKind:a.summaryKind,value});return value;
}
// Positive evidence requires a product AND an event, never merely a theme.
// A false result is an explicit conflict; undefined means insufficient evidence.
export function commonProductDecision(a:Article,b:Article):boolean|undefined{
 const x=facts(a),y=facts(b);if(!x.product||!y.product)return;
 if(x.product!==y.product)return false;
 if(x.kind&&y.kind&&x.kind!==y.kind)return false;
 if(!x.kind||x.kind!==y.kind)return;
 if(x.action!==y.action)return false;
 for(const k of ['horizon','reference','day','rank'] as const)if(x[k]&&y[k]&&x[k]!==y[k])return false;
 if(x.measure&&y.measure&&x.measure!==y.measure){
  // Return headlines may round; the existing precise-performance resolver
  // must supply evidence before those reports are joined.
  return false;
 }
 const hours=x.kind==='launch'?EVENT_HOURS.launch:EVENT_HOURS.product;
 if(!withinEventHours(a,b,hours))return false;
 if(a.date!==b.date&&(!x.reference||x.reference!==y.reference))return;
 if(x.kind==='launch')return true;
 if(x.kind==='fee'&&x.action&&y.action&&x.measure===y.measure)return true;
 if(['buy','sell','aum','payout','return'].includes(x.kind)&&x.measure&&x.measure===y.measure&&x.horizon===y.horizon){
  // A ranking and a numerical return are not the same measurement. Nor can
  // an unspecified horizon attach arbitrarily when another period is stated.
  if(x.rank!==y.rank)return;
  return true;
 }
 return;
}

// Strategy-wide notices use the same issuer/topic/action/date structure for
// every supported strategy. No daily product-specific exception is required.
export function investorNoticeKeys(articles:Article[]){
 const institutions:[RegExp,string][]=[[/금융감독원|\bFSS\b/,'fss'],[/금융위원회/,'fsc'],[/한국거래소/,'krx'],[/\bSEC\b/,'sec']];
 const subjects:[RegExp,string][]=[[/커버드콜|COVERED.?CALL/,'covered-call'],[/레버리지|LEVERAGED/,'leverage'],[/인버스|INVERSE/,'inverse'],[/비트코인|BITCOIN/,'bitcoin'],[/금현물|금선물|GOLDETF/,'gold'],[/퇴직연금|IRP/,'pension']];
 const rows=articles.flatMap(a=>{
  const t=compactEventText(a.title);
  if(!/ETF|상장지수펀드/.test(t)||/송구|사과|심려|정책실패|칼럼|기고|오피니언|기자수첩|인터뷰|사설|비교|반박|해명|후속|정정|취소|철회|제재|과징금|조사|검사|적발|규제|개정|법안|의무화|거래정지|상장폐지|청산|판매중단|분배금중단/.test(t))return [];
  if(!/주의|유의|경고|금물|현혹|맹신|손실|위험|확정수익|수익보장|분배금.*원금|원금.*분배금/.test(t)||product(a.title))return [];
  if(new RegExp('(?:'+brand+')[가-힣0-9]|\\([A-Z]{2,5}\\)').test(t))return [];
  const agencies=institutions.filter(([r])=>r.test(t)).map(([,v])=>v),topics=subjects.filter(([r])=>r.test(t)).map(([,v])=>v).sort();
  if(agencies.length>1||!topics.length)return [];
  const explicit=t.match(/(?:(\d{1,2})월)?(\d{1,2})일(?:발표|안내|배포)/);
  const date=explicit?a.date.slice(0,4)+'-'+(explicit[1]||a.date.slice(5,7)).padStart(2,'0')+'-'+explicit[2].padStart(2,'0'):a.date;
  return [{a,agency:agencies[0]||'',topic:topics.join('+'),date}];
 });
 const keys=new Map<string,string>();
 for(const row of rows){
  const peers=rows.filter(p=>p.date===row.date&&p.topic===row.topic&&withinEventHours(p.a,row.a,EVENT_HOURS.notice));
  const agencies=[...new Set(peers.map(p=>p.agency).filter(Boolean))];
  const agency=row.agency||(agencies.length===1?agencies[0]:'');
  if(agency)keys.set(row.a.id,['notice','investor-caution',agency,row.topic,row.date].join(':'));
 }
 return keys;
}
