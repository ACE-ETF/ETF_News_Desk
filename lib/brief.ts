import {aumEventKeys} from './aum-events';
import {policyIssueKeys,policyIssueDecision,comparePolicyRepresentatives,selectPolicyRepresentative,presentPolicyIssue,type PolicyIssue} from './policy-issues';
import {serviceEventKeys,isEtfServiceReport} from './service-events';
import {matchingArticle,canonicalArticleUrl,commonProductDecision,differentPolicyActions,withinEventHours,EVENT_HOURS} from './event-identity';
import {launchEventKeys} from './launch-events';
import {announcementEventKeys,releaseEventKeys,bulletinEventKeys,isRoundupTitle} from './announcement-events';
import {fundFlowAnnouncementKeys,isFirstDayFlowReport} from './fund-flow-announcements';
import {isBondAumStory,bondMilestoneKeys} from './bond-milestones';
import {canJoinUnspecifiedFlow} from './overseas-events';
import {sourceDateNote} from './insights';
import {distributionEventKeys} from './distribution-events';
import {canGroupStories,canJoinRecordMilestone,isCryptoStory} from './story-events';
import {importance} from './ranking';
import type {Article} from './news';
export type Story={a:Article;others:Article[];relatedKind?:'coverage';groupingReasons?:string[];issue?:PolicyIssue};
function aceAllocationSeminarKey(article: Article): string {
 const title = article.title.normalize('NFKC');
 if (!/한투운용|한국투자신탁운용/.test(title) || !/채권\s*혼합/.test(title) || !/ETF/i.test(title)) return '';
 const named = /한투스테이션/.test(title);
 const seminar = /세미나|라이브/.test(title) && /자산배분|6종/.test(title);
 const verified = article.summaryKind === 'summary' && /세미나/.test(article.summary || '') && /ETF 6종/.test(article.summary || '');
 return named || seminar || verified ? 'ace:bond-mix-allocation-seminar:' + article.date : '';
}

function kiwoomComicKey(article: Article): string {
 const title = article.title.normalize('NFKC');
 if (!/키움(?:투자)?(?:자산)?운용/.test(title) || !/ETF/i.test(title)) return '';
 if (!/인스타툰|웹툰.*인스타그램/.test(title) || !/공개|소개|알린다|소통 강화/.test(title)) return '';
 if (/후속|새 시즌|시즌\s*\d|\d+화|이벤트|공모전/.test(title)) return '';
 return 'kiwoom:etf-instagram-comic:' + article.date;
}

function batteryMilestone(article: Article): string {
 const title = article.title.normalize('NFKC');
 if (!/삼성(?:자산)?운용|KODEX/i.test(title) || !/ETF/i.test(title) || !/순자산/.test(title)) return '';
 if (/레버리지|인버스|비교|전망|목표|\[증권톡톡\]/.test(title)) return '';
 const named = /전고체[\s·]*(?:배터리[\s·]*)?ESS/i.test(title);
 const alias = /배터리|ESS|삼성SDI.{0,8}LG엔솔/.test(title);
 const amount = title.match(/순자산\s*(3,?342|3,?000|3천)\s*억/);
 if (!amount || !(named || alias && /^3,?342$/.test(amount[1]))) return '';
 return 'kodex:battery-ess:3000:3342:' + article.date;
}

function isCoveredBatteryRoundup(story: Story, stories: Story[]): boolean {
 const {a} = story;
 if (!/^\[증권톡톡\].*삼성운용.*배터리TOP2 ETF.*순자산 3000억.*한투운용.*메모리반도체 ETF.*상장/.test(a.title)) return false;
 return stories.some(s => s.a.date === a.date && !!batteryMilestone(s.a))
  && stories.some(s => s.a.date === a.date && /ACE.*메모리반도체.*ETF.*상장/i.test(s.a.title));
}
export function briefStories(stories:Story[],limit=10){
 const rating=(s:Story)=>Math.max(...[s.a,...s.others].map(a=>importance(a).score));
 const eligible=stories.filter(s=>!s.issue?.repeat&&!sourceDateNote(s.a)&&rating(s)>=20&&s.a.category!=='마케팅'&&!isRoundupTitle(s.a.title)&&!isCoveredBatteryRoundup(s,stories));
 const selected:Story[]=[];const counts=new Map<string,number>();
 const add=(story:Story)=>{if(selected.length>=limit||selected.includes(story))return false;if(isCryptoStory(story.a)&&selected.some(s=>isCryptoStory(s.a)))return false;const n=counts.get(story.a.category)||0;if(n>=Math.ceil(limit*0.4)&&rating(story)<60)return false;selected.push(story);counts.set(story.a.category,n+1);return true};
 // Use the incoming importance/time order; no reserved slots for an editorial theme.
 for(const story of eligible)add(story);
 return selected;
}
function taxGuideKey(article: Article): string {
 const title = article.title.normalize('NFKC');
 if (!/미래에셋(?:자산)?운용/.test(title) || !/ETF/i.test(title)) return '';
 if (/개정|재발간|후속|이벤트|세미나|라이브|이모저모|앱 업데이트|\d+판/.test(title)) return '';
 const launch = /절세/.test(title) && /가이드(?:\s*북)?[’\x27”"]?\s*(?:발간|발행|출시|공개)/.test(title);
 const accountStrategy = /절세\s*전략\s*제시/.test(title) && /계좌.{0,12}세금\s*달라/.test(title);
 const verified = article.summaryKind === 'summary' && /TIGER ETF 절세 투자 가이드북을 발간/.test(article.summary || '');
 return launch || accountStrategy || verified ? 'mirae:tiger-etf-tax-guide:' + article.date : '';
}
// Match return/distribution excerpts to one named product announcement. A generic
// issuer headline inherits a product only from unambiguous same-day evidence.
export function performanceEventKeys(articles:Article[]):Map<string,string>{
 const issuers:[RegExp,string][]=[[/KB(?:자산)?운용|RISE/i,'RISE'],[/삼성(?:자산)?운용|KODEX/i,'KODEX'],[/미래에셋(?:자산)?운용|TIGER/i,'TIGER'],[/한국투자신탁운용|한투운용|ACE/i,'ACE'],[/신한(?:자산)?운용|SOL/i,'SOL'],[/한화(?:자산)?운용|PLUS/i,'PLUS'],[/키움(?:투자)?(?:자산)?운용|KIWOOM/i,'KIWOOM']];
 const compact=(s:string)=>s.normalize('NFKC').replace(/美/g,'미국').replace(/[\s'"‘’“”]/g,'').toUpperCase();
 const records=articles.map(a=>{
  const title=compact(a.title),text=title+(a.summaryKind==='summary'?compact(a.summary||''):'');
  const issuer=issuers.filter(([r])=>r.test(title)).map(([,v])=>v);
  if(issuer.length!==1||!/ETF/.test(title)||!/수익률|수익|성과|배당투자/.test(text)||/목표|예상|전망|비교|상위.*종|이모저모|증권톡톡/.test(title))return;
  const product=text.match(/(RISE|KODEX|TIGER|ACE|SOL|PLUS|KIWOOM)([가-힣A-Z0-9&+().·%-]+?)ETF/)?.[0]?.replace(/ETF$/,'')||'';
  const match=text.match(/(?:수익률|수익|성과)[^%]{0,18}?(-?\d+(?:\.\d+)?)%/)||title.match(/(-?\d+(?:\.\d+)?)%/);
  const raw=match?.[1]||'',value=match?Number(raw):undefined,precision=raw.includes('.')?raw.split('.')[1].length:0;
  const period=title.match(/(\d+)(개월|년)(?:간)?수익률/)?.[0]||(/연초|올해/.test(title)?'ytd':/상장후|상장이후|출시후/.test(text)?'inception':'');
  const payouts=[...text.matchAll(/(?:분배금|배당금)(?:은|이|이?좌당|1좌당|누적|총|약)*?(\d[\d,]*)원/g)].map(m=>Number(m[1].replace(/,/g,'')));
  return {a,title,issuer:issuer[0],product,value,precision,period,payouts,rank:title.match(/(\d+)위/)?.[1]||''};
 }).filter((x):x is NonNullable<typeof x>=>!!x);
 const keys=new Map<string,string>();
 const compatible=(x:typeof records[number],y:typeof records[number])=>{
  if(x.period&&y.period&&x.period!==y.period)return false;
  if(x.rank&&x.rank!==y.rank&&!(y.a.summaryKind==='summary'&&compact(y.a.summary||'').includes(x.rank+'위')))return false;
  const tolerance=Math.pow(10,-Math.min(x.precision,y.precision))/2;
  return (x.value===undefined||y.value===undefined||Math.abs(x.value-y.value)<tolerance+1e-8)&&(!x.payouts.length||!y.payouts.length||x.payouts.some(n=>y.payouts.includes(n)));
 };
 for(const x of records){
  const anchors=records.filter(y=>y.product&&y.value!==undefined&&x.issuer===y.issuer&&x.a.date===y.a.date&&compatible(x,y)&&(!x.product||x.product===y.product));
  const candidates=anchors.filter(y=>{
   if(x.product)return true;
   if(x.value===undefined&&!x.title.includes(y.product.replace(new RegExp('^'+y.issuer),'')))return false;
   const features=['미국','한국','중국','일본','고배당','배당','반도체','채권','S&P500','나스닥100','코스피200','금현물','커버드콜','레버리지','인버스'];
   const present=features.filter(f=>x.title.includes(f));
   return present.length>0&&present.every(f=>y.product.includes(f));
  });
  // Keep the most precise measurement for each product/period, rather than
  // making an integer headline a bridge between conflicting exact returns.
  const strongest=candidates.filter(y=>!candidates.some(z=>z.product===y.product&&z.period===y.period&&z.precision>y.precision));
  const signatures=[...new Set(strongest.map(y=>[y.product,y.period||'unspecified',y.value,y.payouts.join(',')].join(':')))];
  if(signatures.length===1)keys.set(x.a.id,'performance:'+x.a.date+':'+signatures[0]);
 }
 return keys;
}

// Resolve narrowly identified product announcements before broader title similarity.
// A feed may stamp a syndicated copy after midnight; a 24-hour bound keeps the
// same release together without merging announcements from separate days.
function productAnnouncementKey(a:Article):string {
 const t=a.title.normalize('NFKC').replace(/[\s‘’'“”"]/g,'');
 const checked=a.summaryKind==='summary'?(a.summary||'').replace(/\s/g,''):'';
 if(/삼성(?:자산)?운용|KODEX/i.test(t+checked)&&/ETF/i.test(t)&&/미국머니마켓|달러파킹/.test(t)
   &&/돌파|넘어|넘었|만에/.test(t)&&!/(?:조달러|억달러|USD|유로|EUR|\$)|레버리지|인버스|환헤지|\(H\)/i.test(t)
   &&!(/유입|순매수|순유입|유출/.test(t)&&!/순자산/.test(t))){
  const amount=t.match(/(\d[\d,.]*)조(?:원|돌파|넘|$)/)||t.match(/(\d[\d,.]*)조/);
  if(amount&&!/조\d/.test(t))return 'kodex-us-money-market-aum:'+amount[1].replace(/,/g,'');
 }
 if(/한국투자(?:신탁)?운용|한투운용|ACE/i.test(t)&&/고배당/.test(t)
   &&(/커버드콜/.test(t)||/ACE고배당주Plus커버드콜액티브/i.test(checked))
   &&/특별배당|분배금|분배/.test(t)
   &&!/삭감|중단|축소|정정|연기|정책변경/.test(t)){
  const month=t.match(/(\d{1,2})월/)?.[1]||a.date.slice(5,7);
  return 'ace-high-dividend-covered-call-payout:'+a.date.slice(0,4)+':'+month;
 }
 return '';
}

function representativeScore(a:Article){
 const t=a.title;
 return (isRoundupTitle(t)?0:1e6)+(a.summaryKind==='summary'?1e5:0)+importance(a).score*100
  +(a.summary?1000:0)+(t.match(/\d[\d,.]*\s*(?:조|억|원|%)/g)?.length||0)*15
  +(/연초|올해|일간|주간|월간|\d+개월|\d+년/.test(t)?20:0)+Math.min(t.length,150)/10;
}
function compareRepresentative(a:Article,b:Article){
 return representativeScore(b)-representativeScore(a)||b.published.localeCompare(a.published)||a.id.localeCompare(b.id);
}
type Match={same:boolean;conflict:boolean;reason:string};

export function groupStories(input:Article[],enabled=true):Story[]{
 if(!enabled)return input.map(a=>({a,others:[]}));
 const originals=new Map(input.map(a=>[a.id,a]));
 const articles=[...originals.values()].map(matchingArticle);
 const policyKeys=policyIssueKeys(articles);
 const aumKeys=aumEventKeys(articles);
 const batteryAnchors=new Set(articles.filter(a=>/전고체배터리ESS\s*TOP2플러스/i.test(a.title)).map(batteryMilestone).filter(Boolean));
 const launchKeys=launchEventKeys(articles);
 const flowAnnouncementKeys=fundFlowAnnouncementKeys(articles);
 const announcementKeys=new Map([...announcementEventKeys(articles),...releaseEventKeys(articles,flowAnnouncementKeys),...bulletinEventKeys(articles)]);
 const serviceKeys=serviceEventKeys(articles);
 const performanceKeys=performanceEventKeys(articles);
 const distributionKeys=distributionEventKeys(articles);
 const bondKeys=bondMilestoneKeys(articles);
 const taxGuideAnchors=new Set(articles.filter(a=>/절세.{0,12}가이드\s*북/.test(a.title)&&/발간|출시|공개/.test(a.title)).map(taxGuideKey).filter(Boolean));
 const storyKey=(a:Article)=>{const t=a.title;
  if(/한화(?:자산)?운용|\bPLUS\b/i.test(t)&&/HBM/i.test(t)&&/순매수|개인.*(?:유입|자금)/.test(t))return 'hanwha:hbm:personal-flow:'+a.date;
  const issuer=/한화(?:자산)?운용/.test(t)?'한화':/키움(?:투자)?(?:자산)?운용|KIWOOM/i.test(t)?'키움':'';
  const theme=/HBM.*반도체|HBM/i.test(t)?'HBM':/코스닥\s*150.*커버드콜/.test(t)?'코스닥150커버드콜':'';
  const amount=t.match(/(\d[\d,]*(?:\.\d+)?)\s*(조|억)/),flow=/순자산/.test(t)?'순자산':/유입|순매수|순유입/.test(t)?'유입':'';
  if(issuer&&theme&&amount&&flow)return [issuer,theme,flow,amount[1].replace(/,/g,''),amount[2]].join(':');
  if(!/특별\s*배당|특별\s*분배|분배금|분배/.test(t))return '';
  const fund=t.replace(/\s+/g,'').toUpperCase().match(/(ACE|TIGER|KODEX|RISE|SOL|PLUS|HANARO|KIWOOM)(코스피200|코스닥150|200)/)?.[0];
  return fund?'distribution:'+fund+':'+(t.match(/(\d{1,2})월/)?.[1]||a.date.slice(5,7)).padStart(2,'0'):'';
 };
 const yes=(reason:string):Match=>({same:true,conflict:false,reason});
 const no=(reason:string):Match=>({same:false,conflict:true,reason});
 const unknown:Match={same:false,conflict:false,reason:'insufficient-evidence'};
 const cache=new Map<string,Match>();
 const urls=new Map(articles.map(a=>[a.id,canonicalArticleUrl(a.url)]));
 const productKeys=new Map(articles.map(a=>[a.id,productAnnouncementKey(a)]));
 const fallbackKeys=new Map(articles.map(a=>[a.id,storyKey(a)]));
 const match=(a:Article,b:Article):Match=>{
  const cacheKey=JSON.stringify([a.id,b.id].sort());const prior=cache.get(cacheKey);if(prior)return prior;
  const decide=():Match=>{
   if(a.id===b.id||urls.get(a.id)===urls.get(b.id))return yes('same-url');
   const policy=policyIssueDecision(a,b,policyKeys);
   if(policy!==undefined)return policy?yes('policy-issue-update'):no('different-policy-issues');
   const ax=aumKeys.get(a.id),bx=aumKeys.get(b.id);
   if(ax&&bx){const reference=(t:string)=>t.replace(/\s/g,'').match(/(\d{1,2}월\d{1,2}일)(?:기준|현재)/)?.[1];const ad=reference(a.title),bd=reference(b.title);return ax===bx&&(!ad||!bd||ad===bd)&&withinEventHours(a,b,36)?yes('named-fund-aum-announcement'):no('different-aum-announcements');}
   if(ax||bx)return no('unresolved-aum-announcement');
   if(differentPolicyActions(a,b))return no('different-policy-actions');
   if(isRoundupTitle(a.title)!==isRoundupTitle(b.title))return no('roundup-versus-single-event');
   const serviceA=serviceKeys.get(a.id),serviceB=serviceKeys.get(b.id);
   if((serviceA||serviceB)&&isEtfServiceReport(a)&&isEtfServiceReport(b)){
    if(!serviceA||!serviceB)return no('unresolved-service');
    return serviceA===serviceB&&withinEventHours(a,b,EVENT_HOURS.product)?yes('service'):no('different-services');
   }
   const firstA=isFirstDayFlowReport(a),firstB=isFirstDayFlowReport(b);
   if(firstA||firstB){
    const fa=flowAnnouncementKeys.get(a.id),fb=flowAnnouncementKeys.get(b.id);
    if(fa?.startsWith('first-day-flow:')&&fb?.startsWith('first-day-flow:'))return fa===fb&&withinEventHours(a,b,EVENT_HOURS.product)?yes('first-day-flow'):no('different-first-day-flow');
    return no(firstA!==firstB?'first-day-versus-other-event':'unresolved-first-day-flow');
   }
   const productA=productKeys.get(a.id),productB=productKeys.get(b.id);
   if(productA&&productB&&withinEventHours(a,b,24)){
    const deadline=(t:string)=>t.match(/(\d{1,2})일까지/)?.[1],da=deadline(a.title),db=deadline(b.title);
    if(da&&db&&da!==db)return no('different-deadlines');
    // A scoped announcement still has to respect explicit payout/amount facts.
    if(commonProductDecision(a,b)===false)return no('different-product-facts');
    return productA===productB?yes('product-announcement'):no('different-product-announcements');
   }
   for(const [rule,keys,hours] of [
    ['service',serviceKeys,EVENT_HOURS.product],['announcement',announcementKeys,EVENT_HOURS.launch],['launch',launchKeys,EVENT_HOURS.launch],
    ['verified-flow',flowAnnouncementKeys,EVENT_HOURS.product],['performance',performanceKeys,EVENT_HOURS.product],
   ] as [string,Map<string,string>,number][]){
    const x=keys.get(a.id),y=keys.get(b.id);
    if(x&&y){const limit=x.startsWith('notice:')?EVENT_HOURS.notice:hours;return x===y&&withinEventHours(a,b,limit)?yes(rule):no('different-'+rule);}
   }
   if(withinEventHours(a,b,EVENT_HOURS.product)){
    for(const [rule,key] of [['allocation-seminar',aceAllocationSeminarKey],['comic',kiwoomComicKey],['battery',batteryMilestone],['tax-guide',taxGuideKey]] as [string,(a:Article)=>string][]){
     const x=key(a),y=key(b);
     if(x&&x===y&&(rule!=='battery'||batteryAnchors.has(x))&&(rule!=='tax-guide'||taxGuideAnchors.has(x)))return yes(rule);
    }
   }
   if(isBondAumStory(a)&&isBondAumStory(b)){
    const x=bondKeys.get(a.id),y=bondKeys.get(b.id);
    return x&&x===y&&withinEventHours(a,b,EVENT_HOURS.product)?yes('bond-milestone'):no('different-or-ambiguous-bond-milestones');
   }
   const da=distributionKeys.get(a.id),db=distributionKeys.get(b.id);
   if(da&&db)return da===db&&withinEventHours(a,b,EVENT_HOURS.product)?yes('distribution'):no('different-distributions');
   const flow=canJoinUnspecifiedFlow(a,b,articles);
   if(flow!==undefined)return flow?yes('unambiguous-flow-period'):no('different-or-ambiguous-flow-periods');
   const milestone=canJoinRecordMilestone(a,b,articles);
   if(milestone!==undefined)return milestone?yes('unambiguous-milestone'):no('different-or-ambiguous-milestones');
   const common=commonProductDecision(a,b);
   if(common!==undefined)return common?yes('product-event-facts'):no('different-product-facts');
   const key=fallbackKeys.get(a.id);
   if(key&&key===fallbackKeys.get(b.id)&&a.date===b.date&&withinEventHours(a,b,EVENT_HOURS.product))return yes('legacy-event');
   return canGroupStories(a,b)?yes('event-or-title-evidence'):unknown;
  };
  const result=decide();cache.set(cacheKey,result);return result;
 };
 // Membership is computed in a stable evidence order, independently of the UI's
 // importance/time sort. Compare every member, not the mutable display headline.
 const specificity=(a:Article)=>[serviceKeys,announcementKeys,launchKeys,flowAnnouncementKeys,performanceKeys,distributionKeys,bondKeys].filter(k=>k.has(a.id)).length*1000
  +(a.summaryKind==='summary'?100:0)+(a.title.match(/\d+(?:[,.]\d+)*\s*(?:조|억|원|%|개월|년)/g)?.length||0)*10;
 const ordered=[...articles].sort((a,b)=>specificity(b)-specificity(a)||compareRepresentative(originals.get(a.id)!,originals.get(b.id)!));
 // A vague report can resemble two explicitly different events. Decide that
 // ambiguity before attaching it anywhere, so a later reconciliation cannot
 // silently assign it to whichever event happened to be visited first.
 const ambiguous=new Set<string>();
 for(const a of ordered){
  const neighbors=ordered.filter(b=>b.id!==a.id&&match(a,b).same);
  if(neighbors.some((b,i)=>neighbors.slice(i+1).some(c=>match(b,c).conflict)))ambiguous.add(a.id);
 }
 let clusters:Article[][]=[];
 const compatible=(left:Article[],right:Article[])=>left.every(a=>right.every(b=>!match(a,b).conflict));
 const connected=(left:Article[],right:Article[])=>left.some(a=>!ambiguous.has(a.id)&&right.some(b=>!ambiguous.has(b.id)&&match(a,b).same));
 for(const a of ordered){
  const candidates=clusters.filter(c=>compatible(c,[a])&&connected(c,[a]));
  if(!candidates.length||!candidates.every(c=>candidates.every(d=>compatible(c,d)))){clusters.push([a]);continue}
  const members=[...candidates.flat(),a];clusters=clusters.filter(c=>!candidates.includes(c));clusters.push(members);
 }
 // Reconcile a later alias with any member of an earlier group. A generic title
 // touching incompatible events stays separate instead of becoming a bridge.
 let changed=true;
 while(changed){
  changed=false;
  for(const left of clusters){
   const candidates=clusters.filter(right=>right!==left&&compatible(left,right)&&connected(left,right));
   if(!candidates.length||!candidates.every(c=>candidates.every(d=>compatible(c,d))))continue;
   const members=[...left,...candidates.flat()];clusters=clusters.filter(c=>c!==left&&!candidates.includes(c));clusters.push(members);changed=true;break;
  }
 }
 const positions=new Map(input.map((a,i)=>[a.id,i]));
 return clusters.sort((a,b)=>Math.min(...a.map(x=>positions.get(x.id)!))-Math.min(...b.map(x=>positions.get(x.id)!))).map(members=>{
  const policy=members.every(a=>policyKeys.has(a.id));
  const originalMembers=members.map(a=>originals.get(a.id)!);
  const representative=policy?selectPolicyRepresentative(originalMembers):undefined;
  const sorted=originalMembers.sort((a,b)=>representative?(a.id===representative.id?-1:b.id===representative.id?1:comparePolicyRepresentatives(a,b)):compareRepresentative(a,b)),a=sorted[0];
  const issue=policy?presentPolicyIssue(sorted,policyKeys):undefined;
  const reasons=new Set<string>();
  for(let i=0;i<members.length;i++)for(let j=i+1;j<members.length;j++){const evidence=match(members[i],members[j]);if(evidence.same)reasons.add(evidence.reason)}
  return {a,others:sorted.slice(1),groupingReasons:[...reasons].sort(),...(issue?{issue}:{})};
 });
}
