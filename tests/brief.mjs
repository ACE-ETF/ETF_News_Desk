import fs from 'node:fs';import {stripTypeScriptTypes} from 'node:module';import assert from 'node:assert/strict';
const url=s=>'data:text/javascript;base64,'+Buffer.from(stripTypeScriptTypes(s,{mode:'transform'})).toString('base64');
const policyURL=url(fs.readFileSync('lib/policy-issues.ts','utf8').replace("import config from './policy-issues.json';",'const config='+fs.readFileSync('lib/policy-issues.json','utf8')+';'));
const serviceURL=url(fs.readFileSync('lib/service-events.ts','utf8'));
const identityURL=url(fs.readFileSync('lib/event-identity.ts','utf8'));
const aumURL=url(fs.readFileSync('lib/aum-events.ts','utf8').replaceAll('./event-identity',identityURL));
const bondMilestonesURL=url(fs.readFileSync('lib/bond-milestones.ts','utf8'));
const insightURL=url(fs.readFileSync('lib/insights.ts','utf8'));const holidayURL=url(fs.readFileSync('lib/holidays.ts','utf8'));const classifyURL=url(fs.readFileSync('lib/classify.ts','utf8').replaceAll('./holidays',holidayURL));const rankURL=url(fs.readFileSync('lib/ranking.ts','utf8').replaceAll('./classify',classifyURL).replaceAll('./insights',insightURL));const {compareImportance}=await import(rankURL);const distributionURL=url(fs.readFileSync('lib/distribution-events.ts','utf8'));const overseasURL=url(fs.readFileSync('lib/overseas-events.ts','utf8'));const statementURL=url(fs.readFileSync('lib/statement-events.ts','utf8'));const eventsURL=url(fs.readFileSync('lib/story-events.ts','utf8').replaceAll('./event-identity',identityURL).replaceAll('./statement-events',statementURL).replaceAll('./overseas-events',overseasURL));const flowAnnouncementURL=url(fs.readFileSync('lib/fund-flow-announcements.ts','utf8').replaceAll('./event-identity',identityURL));
const launchURL=url(fs.readFileSync('lib/launch-events.ts','utf8'));
const announcementURL=url(fs.readFileSync('lib/announcement-events.ts','utf8').replaceAll('./event-identity',identityURL));
const {releaseEventKeys,isRoundupTitle}=await import(announcementURL);
const briefURL=url(fs.readFileSync('lib/brief.ts','utf8').replaceAll('./aum-events',aumURL).replaceAll('./policy-issues',policyURL).replaceAll('./service-events',serviceURL).replaceAll('./event-identity',identityURL).replaceAll('./announcement-events',announcementURL).replaceAll('./launch-events',launchURL).replaceAll('./fund-flow-announcements',flowAnnouncementURL).replaceAll('./bond-milestones',bondMilestonesURL).replaceAll('./insights',insightURL).replaceAll('./ranking',rankURL).replaceAll('./overseas-events',overseasURL).replaceAll('./story-events',eventsURL).replaceAll('./distribution-events',distributionURL));const {briefStories,groupStories}=await import(briefURL);
const make=(i,title,category)=>({a:{id:String(i),title,category,published:'2026-10-29T00:00:00Z',source:'검증',url:'https://example.com/'+i,brands:[],date:'2026-10-29'},others:[]});
const stories=[...Array.from({length:12},(_,i)=>make(i,'ETF 순자산 '+(i+1)+'조원 돌파','수급·성과')),...Array.from({length:5},(_,i)=>make(20+i,'운용사 '+i+' ETF 총보수 인하','상품·전략')),make(30,'ETF 특별배당 지급','배당·분배'),make(31,'ETF 신규 상장','신규 상장'),make(32,'ETF 거래정지 안내','제도·시장'),make(33,'ETF 분배금 지급 안내','배당·분배'),make(34,'ETF 경품 이벤트','마케팅')].sort((a,b)=>compareImportance(a.a,b.a));
const selected=briefStories(stories);assert.equal(selected.length,10);assert(selected.some(s=>s.a.category==='제도·시장'));assert(selected.filter(s=>s.a.category==='수급·성과').length<=4);assert(!selected.some(s=>['33','34'].includes(s.a.id)));assert.equal(stories.length,22);
const grouped=groupStories([make(50,'TIGER 200 ETF, 삼성전자 특별배당 반영','배당·분배').a,make(51,'삼성전자 특별배당 효과…TIGER 200 분배금 확대','배당·분배').a]);assert.equal(grouped.length,1);assert.equal(grouped[0].others.length,1);assert.equal(groupStories(grouped.flatMap(g=>[g.a,...g.others]),false).length,2);
console.log('PASS: brief count limit, category diversity, risk retention, routine/marketing exclusions, original data retained, grouped related articles');

const {isRoutineStory}=await import(eventsURL);
const pair=(a,b)=>groupStories([make(100,a,'수급·성과').a,make(101,b,'수급·성과').a]);
assert.equal(pair('Bitcoin ETF inflows climb to $176M as BTC rebounds','Bitcoin spot ETFs attract $175.99 million as all 12 funds avoid outflows').length,1);
assert.equal(pair('BlackRock launches two active European credit ETFs','BlackRock to expand active ETF range with two euro credit strategies').length,1);
assert.equal(pair('Bitcoin ETF inflows hit $176M','Bitcoin ETF outflows hit $176M').length,2);
assert.equal(pair('Bitcoin ETF inflows hit $176M','Bitcoin ETF inflows hit $286M').length,2);
assert.equal(pair('Bitcoin ETF inflows hit $176M','Ethereum ETF inflows hit $176M').length,2);
assert.equal(pair('IBIT ETF inflows hit $176M','FBTC ETF inflows hit $176M').length,2);
assert.equal(pair('Bitcoin ETF October outflows shrink to $26M','Bitcoin ETF daily outflows shrink to $26M').length,2);
assert.equal(pair('Bitcoin ETF inflows on Oct 27 hit $176M','Bitcoin ETF inflows on Oct 28 hit $176M').length,2);
const d1=make(102,'Daily ETF Flows: Junk Bond ETF Inflows','수급·성과').a,d2={...d1,id:'103',url:'https://example.com/103',date:'2026-10-28',published:'2026-10-28T00:00:00Z'};assert.equal(groupStories([d1,d2]).length,2);
assert(isRoutineStory({title:'Vanguard S&P 500 ETF (VOO) Stock Price, News, Quote & History'}));
assert(isRoutineStory({title:'iShares MSCI Japan ETF Options Chain'}));
assert(!isRoutineStory({title:'Vanguard launches a bond ETF with lower fees'}));
console.log('PASS: same-event compression, rounded flow amount, issuer/fund/asset/date/direction/period separation, routine exclusion');

assert.equal(pair('삼성운용, KODEX 미국S&P500·나스닥100 ETF 분배금 지급','삼성자산운용, 미국 대표지수 ETF 2종 분배금 지급').length,1);
assert.equal(pair('KODEX 미국S&P500 ETF 분배금 지급','KODEX 미국나스닥100 ETF 분배금 지급').length,2);
assert.equal(pair('한화운용, 글로벌HBM반도체 ETF 개인 자금 6000억원 유입','PLUS 글로벌HBM반도체, 개인 순매수 1위').length,1);
assert(isRoutineStory({title:"Bitcoin ETF Outflows - Could Top 1000x"}));

assert.equal(pair("미래에셋 '배당커버드콜 ETF' 개인 순매수 2조원 돌파",'미래에셋운용 TIGER 배당커버드콜액티브 ETF, 개인 자금 2.4조원 유입').length,2);
assert.equal(pair("한국투자신탁운용, 'ACE 일라이릴리밸류체인 ETF' 6개월 수익률 1위","한투운용, 'ACE 일라이릴리밸류체인' ETF 헬스케어 패시브 중 수익률 1위").length,1);
assert.equal(pair('ACE 일라이릴리밸류체인 ETF 6개월 수익률 1위','ACE 일라이릴리밸류체인 ETF 3개월 수익률 1위').length,2);
assert.equal(pair('ACE 일라이릴리밸류체인 ETF 6개월 수익률 1위','ACE 일라이릴리밸류체인 ETF 6개월 수익률 2위').length,2);
assert.equal(pair('TIGER 배당커버드콜 ETF 개인 순매수 2조원','TIGER 배당커버드콜 ETF 개인 순매수 3조원').length,2);
assert.equal(pair('금감원, 퇴직연금 ETF 투자한도·위험등급 동시 표기해야','퇴직연금 ETF 투자한도 100%, 원리금 보장 의미 아닙니다').length,1);
console.log('PASS: historical Korean product coverage; period, rank and amount guards');

const announcement=make(201,'삼성운용, KODEX 미국S&P500·나스닥100 ETF 분배금 117원·71원 지급…28일 지급','배당·분배').a;
const repeats=[make(202,'삼성자산운용, KODEX 미국 대표지수 ETF 분배금 지급','배당·분배').a,make(203,'삼성자산운용, KODEX 미국지수 ETF 분배금 지급','배당·분배').a,make(204,'삼성자산운용, KODEX 미국S&P500 ETF 분배금 117원 지급','배당·분배').a];
assert.equal(groupStories([announcement,...repeats]).length,1);
assert.equal(groupStories([...repeats,announcement]).length,1);
assert.equal(groupStories([announcement,make(205,'KODEX 미국S&P500 ETF 분배금 118원 지급','배당·분배').a]).length,2);
assert.equal(groupStories([announcement,make(206,'KODEX 미국S&P500 ETF 11월 분배금 117원 지급','배당·분배').a]).length,2);
assert.equal(groupStories([announcement,make(207,'KODEX 미국S&P500 ETF 분배금 117원 29일 지급','배당·분배').a]).length,2);
assert.equal(groupStories([announcement,make(208,'KODEX 미국S&P500 ETF 분배금 삭감','배당·분배').a]).length,2);
console.log('PASS: combined-announcement anchor, generic index aliases, single-fund excerpt, amount/month/payment-date/risk guards');

const cryptoBrief=briefStories([make(301,'SEC approves new Bitcoin ETF rules','제도·시장'),make(302,'SEC reviews Ethereum ETF rules','제도·시장'),make(303,'Vanguard launches a bond ETF','신규 상장'),make(304,'iShares ETF expense ratio cuts','상품·전략'),make(305,'SPDR launches a gold ETF','신규 상장')]);
assert.equal(cryptoBrief.filter(s=>/Bitcoin|Ethereum/.test(s.a.title)).length,1);
assert(cryptoBrief.some(s=>/bond/.test(s.a.title)));assert(cryptoBrief.some(s=>/gold/.test(s.a.title)));
console.log('PASS: one crypto issue in the core briefing, other asset stories retained');

const {isCryptoStory}=await import(eventsURL);
for(const title of ['Hyperliquid ETF Debuts on Nasdaq','Zcash ETF inflows','Dogecoin ETF launch','IBIT inflows','하이퍼리퀴드 ETF 상장'])assert(isCryptoStory({title}),title);
assert(!isCryptoStory({title:'SOL AI반도체 ETF'}));

const {insightKind}=await import(insightURL);
const ideas=['프런티어AI, 앤트로픽(Anthropic) 담은 ETF','글로벌 운용자산 380조 원… 세계 ETF 시장서 11위 올라','반도체 주춤하자 K뷰티 날았다…화장품 ETF 한달 새 40%↑','IT株 54곳 산업재로 이동…삼성SDI·LG전자 ETF 3200억 매물 쏟아질듯'];
const rankingModule=await import(rankURL);
for(const title of ideas){assert(insightKind({title}));assert(importanceForTest(title)>=20&&importanceForTest(title)<35)}
function importanceForTest(title){return rankingModule.importance({title,category:'상품·전략'}).score}

const insightBrief=briefStories([...stories,...ideas.map((t,i)=>make(400+i,t,'상품·전략'))].sort((a,b)=>compareImportance(a.a,b.a)));
assert(insightBrief.some(s=>s.a.id==='32'));assert.equal(insightBrief.length,10);
const smallLimit=briefStories([make(500,'ETF 총보수 인하','상품·전략'),make(501,ideas[0],'상품·전략')],1);assert.equal(smallLimit[0].a.id,'500','analysis has no reserved slot');
assert.equal(rankingModule.importance({title:'SEC approves new ETF portfolio rules',category:'제도·시장'}).score,60,'opinion signal must not stack on regulation');
assert(!insightKind({title:'새로운 액티브 ETF 상품 안내'}));console.log('PASS: modest analysis signals, ten initial stories, no reserved slots or stacked opinion boosts');

const speech=(id,title,published='2026-10-29T14:00:00Z')=>({...make(id,title,'제도·시장').a,published,date:new Date(Date.parse(published)+9*3600000).toISOString().slice(0,10)});
const speechTitles=[
 '하준경 “레버리지 ETF 논란 송구… 최종 결정은 금융위”',
 '하준경, 레버리지 ETF 논란에 "손실 본 분들 있어 송구... 최종 결정은 금융위"',
 '하준경, 레버리지 ETF 손실에 "송구"…정책 실패엔 선 긋고 "금융위 결정"',
 '하준경 정책실장 "송구스럽다"...레버리지ETF 논란에 사과',
 '“국민께 송구”…하준경 정책실장, 레버리지 ETF 논란 사과',
 '야당 레버리지 ETF 도입 추궁‥하준경 "국민께 심려 끼쳐 송구"',
 '하준경 청와대 정책실장 "ETF로 국민 큰 변동성 노출…대책 마련"',
 '하준경, 레버리지 ETF에 도입 시기, 주식시장 재평가 맞물려 큰 변동성',
 '하준경 "레버리지 ETF 손실 국민께 송구"…정책 실패엔 선 그어'
];
const statements=speechTitles.map((t,i)=>speech(600+i,t,i===1?'2026-10-29T22:00:00Z':'2026-10-29T14:00:00Z'));
assert.equal(groupStories(statements).length,1,'same statement, title aliases, evening and next morning');
assert.equal(groupStories([...statements].reverse()).length,1);
assert.equal(groupStories([statements[0],speech(620,'권대영 "레버리지 ETF 논란 송구"')]).length,2,'different speaker');
assert.equal(groupStories([statements[0],speech(621,'하준경 "레버리지 ETF 정책 실패 인정"')]).length,2,'opposite stance');
assert.equal(groupStories([statements[0],speech(622,'하준경 "레버리지 ETF 도입 철회 결정"')]).length,2,'new action');
assert.equal(groupStories([statements[0],speech(623,speechTitles[0],'2026-10-30T14:00:00Z')]).length,2,'next separate day');
const day29={...statements[0],summary:'하준경 정책실장은 29일 국감에서 레버리지 ETF 논란에 사과했다.',summaryKind:'summary'};
const day30={...speech(624,speechTitles[0],'2026-10-29T22:00:00Z'),summary:'하준경 정책실장은 30일 국감에서 레버리지 ETF 논란에 사과했다.',summaryKind:'summary'};
assert.equal(groupStories([day29,day30]).length,2,'different explicit event dates');
const summarized={...statements[1],summary:'확인된 발언의 요약입니다.',summaryKind:'summary'};assert.equal(groupStories([statements[0],summarized])[0].a.id,summarized.id);
console.log('PASS: statement event grouping by speaker/topic/stance, midnight syndication, dates and new policy guard, verified-summary representative');

assert.equal(pair('Gold ETF AUM rises to Rs 1.86 lakh crore, top 5 schemes account for 80 pc of assets','Gold ETFs manage ₹1.9 trillion despite Sept correction; top 5 control 80%').length,1);
assert.equal(pair('Gold ETF AUM Rs 1.86 lakh crore','Gold ETF AUM Rs 1.87 lakh crore').length,2);
assert.equal(pair('Gold ETF AUM Rs 1.86 lakh crore','Silver ETF AUM Rs 1.86 lakh crore').length,2);
assert.equal(pair('Gold ETF AUM Rs 1.86 lakh crore in September','Gold ETF AUM Rs 1.86 lakh crore in October').length,2);
assert.equal(pair('Bitcoin Spot ETFs Extend Inflow Streak to Three Days With $137.33 Million','US Bitcoin ETFs Draw $137 Million, Extend Inflow Streak to Three Sessions').length,1);
assert.equal(pair('Ethereum spot ETFs lose $21.41 million as outflows extend to three sessions','U.S. spot Ether ETFs see $21.4M outflow, led by BlackRock on Oct. 28').length,1);
assert.equal(pair('Bitcoin ETFs see $137M inflows over two days','Bitcoin ETFs see $137M daily inflows').length,2);
assert.equal(pair('IBIT ETF inflows hit $137M','Bitcoin spot ETFs draw $137M inflows').length,2);
assert(isRoutineStory({title:'Form FWP VanEck Merk Gold ETF Filed by: VanEck Merk Gold ETF'}));assert(isRoutineStory({title:'U.S. spot XRP ETF inflows exceed $1.8 billion, XRP holders can earn up to $10,000 daily'}));
console.log('PASS: gold AUM currency/rounding, aggregate crypto flow title aliases, date/period/fund boundaries, promotional and filing exclusions');

const productNight={...make(700,'미래에셋 TIGER 미국S&P500 ETF, 개인 순매수 5조원 돌파','수급·성과').a,date:'2026-10-30',published:'2026-10-29T22:00:00Z'};
const productEvening={...make(701,'미래에셋 TIGER 미국S&P500 ETF, 연초 이후 개인 순매수 5조원 돌파','수급·성과').a,date:'2026-10-29',published:'2026-10-29T09:00:00Z'};
assert.equal(groupStories([productNight,productEvening]).length,1,'same cumulative product milestone across midnight');
assert.equal(groupStories([productNight,{...productEvening,title:productEvening.title.replace('5조원','6조원')}]).length,2);

assert.equal(groupStories([productNight,{...productEvening,title:'미래에셋 TIGER 미국S&P500 ETF, 개인 순매수 5조원 돌파…국내 최초'}]).length,1,'same explicitly first cumulative milestone despite omitted horizon');

assert.equal(groupStories([productNight,{...productEvening,title:'미래에셋자산운용 "TIGER 미국S&P500 ETF, 개인 순매수 5조원 처음 넘어"'}]).length,1,'first/record threshold aliases across midnight');

assert.equal(groupStories([productNight,{...productEvening,title:'TIGER 미국S&P500, 개인 순매수 5조원 돌파…국내 ETF 첫 기록'}]).length,1,'omitted ETF suffix and first-record alias');

assert.equal(groupStories([productNight,{...productEvening,title:'미래에셋자산운용, TIGER 미국S&P500 ETF…개인 순매수 첫 5조원 돌파'}]).length,1);
assert.equal(groupStories([{...productNight,title:'TIGER 미국S&P500 ETF, 하루 개인 순매수 5조원 돌파'},{...productEvening,title:'TIGER 미국S&P500 ETF, 하루 개인 순매수 첫 5조원 돌파'}]).length,2,'do not join different daily flow dates');

assert.equal(groupStories([productNight,{...productEvening,title:"TIGER 미국S&P500 ETF, 올 들어 개인 순매수 '5조원' 돌파"}]).length,1,'YTD and quoted amount aliases');

const noAmount={...productEvening,id:'record-no-amount',url:'https://example.com/no-amount',title:'미래에셋자산운용 TIGER 미국S&P500 ETF 개인 순매수 역대 최대'};
assert.equal(groupStories([productNight,noAmount]).length,1,'omitted amount with a unique nearby milestone');
const differentAmount={...productNight,id:'other-record',url:'https://example.com/other',title:productNight.title.replace('5조원','6조원')};
assert.equal(groupStories([productNight,differentAmount,noAmount]).length,3,'ambiguous amount must not absorb the generic record');

assert.equal(pair('U.S. Spot Bitcoin ETFs See $292 Million in 30-Day Net Outflows, First Since Late July','美 비트코인(BTC) 현물 ETF, 30일간 2억9200만달러 순유출…7월 말 이후 처음').length,1,'English/Korean same amount and 30-day horizon');
assert.equal(pair('Bitcoin ETFs lose $255m over 30 days despite BlackRock inflows','美 비트코인(BTC) 현물 ETF, 30일간 2억9200만달러 순유출').length,2,'255M and 292M remain distinct events');
assert.equal(pair('U.S. Spot Bitcoin ETFs Took In $137.3 Million on October 28, Extending Their Inflow Streak to Three Days','美 비트코인 ETF, 전날 1.4억弗 순유입…3거래일 연속').length,1,'explicit date vs previous day, Korean rounded dollar amount');
assert.equal(pair('Bitcoin ETFs reversed outflows with $286M inflo...','Bitcoin ETFs saw $286M inflows over two days, r...').length,1,'reversal direction and unambiguous missing horizon');
assert.equal(pair('Bitcoin ETF inflows on October 28 hit $137.3M','비트코인 현물 ETF, 10월 29일 1억3730만달러 순유입').length,2,'explicit reference dates differ');
const ambiguousFlow=[make(801,'Bitcoin ETFs attract $286M','수급·성과').a,make(802,'Bitcoin ETFs see $286M daily inflows','수급·성과').a,make(803,'Bitcoin ETFs see $286M inflows over two days','수급·성과').a];
assert.equal(groupStories(ambiguousFlow).length,3,'unknown horizon cannot bridge daily and two-day totals');
const topicMarketURL=url(fs.readFileSync('lib/market.ts','utf8').replaceAll('./aum-events',aumURL).replaceAll('./policy-issues',policyURL).replaceAll('./service-events',serviceURL).replaceAll('./insights',insightURL));
const topicsURL=url(fs.readFileSync('lib/flow-topics.ts','utf8').replaceAll('./fund-flow-announcements',flowAnnouncementURL).replaceAll('./announcement-events',announcementURL).replaceAll('./brief',briefURL).replaceAll('./bond-milestones',bondMilestonesURL).replaceAll('./overseas-events',overseasURL).replaceAll('./market',topicMarketURL).replaceAll('./ranking',rankURL).replaceAll('./insights',insightURL));
const {compressFlowTopics}=await import(topicsURL);
const {category:announcementCategory}=await import(classifyURL);
const announcementTitles=[
 '삼성자산운용, ETF 교육에 콘텐츠 차별화…구독자 10만명 돌파',
 'KB자산운용, 美 우주항공 ETF 중 스페이스X 비중 최대',
 "KB자산운용, 우주·위성통신 기업 담은 'RISE 미국우주위성통신 ETF' 주목",
 'KB자산운용, 우주위성통신 ETF에 스페이스X 30.4% 편입…광통신 인프라도 투자',
 "KB운용, 우주 데이터센터 주목…'RISE 미국우주위성통신 ETF' 제시",
 '삼성자산운용, ETF 교육 콘텐츠 경쟁력 인정...디지털 광고 대상 우수상',
 "삼성자산운용 ETF 채널 '강남역8번출구', 디지털 광고 대상 우수상",
 '삼성자산운용, ETF 교육 콘텐츠로 대한민국 디지털 광고 대상 우수상',
 "ETF 교육에 예능 접목…삼성운용 '강남역8번출구' 광고 대상 우수상",
 '삼성자산운용, ETF 교육 컨텐츠 ‘생각하는 도형’ 디지털 광고 대상 우수상',
 "삼성자산운용, ETF 교육 유튜브 '강남역8번출구'로 디지털광고대상 우수상 수상",
 '삼성자산운용, ETF 교육도 예능처럼…‘강남역8번출구’ 디지털 광고 대상 우수상'
];
const announcements=announcementTitles.map((t,i)=>({...make('announcement-'+i,t,announcementCategory(t)).a,date:'2026-12-09',published:'2026-12-09T01:00:00Z'}));
for(const input of [announcements,[...announcements].reverse(),[...announcements.slice(5),...announcements.slice(0,5)]]){
 const result=compressAnnouncement(input);
 assert.deepEqual(result.map(s=>s.others.length+1).sort((a,b)=>a-b),[4,8],'12 reported headlines form two issues regardless of input order');
 assert.equal(new Set(result.flatMap(s=>[s.a,...s.others]).map(a=>a.id)).size,12,'all original links retained');
 assert.equal(result.find(s=>s.a.title.includes('삼성')).a.category,'마케팅');
}
function compressAnnouncement(input){return compressFlowTopics(groupStories(input))}
assert.equal(groupStories(announcements,false).length,12,'ungrouped view remains available');
assert.equal(groupStories([announcements[2],{...announcements[4],id:'different-fund',url:'https://example.com/different-fund',title:'KB운용, RISE 미국우주항공 ETF 주목'}]).length,2,'different named funds stay separate');
assert.equal(groupStories([announcements[2],{...announcements[4],id:'different-day',date:'2026-12-10',published:'2026-12-10T01:00:00Z'}]).length,2,'separate publication days stay separate');
const weighted={...announcements[3],id:'weight40',url:'https://example.com/weight40',title:announcements[3].title.replace('30.4%','40.4%')};
assert.equal(groupStories([announcements[2],announcements[3],weighted]).length,3,'different weights and ambiguous unnamed measurement stay separate');
const secondMilestone={...announcements[0],id:'subscribers20',url:'https://example.com/subscribers20',title:announcements[0].title.replace('10만명','20만명')};
assert.equal(groupStories([announcements[0],secondMilestone,announcements[6]]).length,3,'conflicting subscriber milestones cannot bridge through an award');
console.log('PASS: reported 12 headlines to 2 issues, order independence, category correction, link retention, distinct products/days/weights/milestones');


const topicEvents=groupStories([make(810,'Bitcoin ETFs lose $255m over 30 days despite BlackRock inflows','수급·성과').a,make(811,'U.S. Spot Bitcoin ETFs See $292 Million in 30-Day Net Outflows','수급·성과').a,make(812,'美 비트코인(BTC) 현물 ETF, 30일간 2억9200만달러 순유출','수급·성과').a,make(813,'Bitcoin ETF Inflows Return as IBIT Trading Volume Shrinks','수급·성과').a,make(814,'SEC approves Bitcoin ETF rules','제도·시장').a].map(a=>({...a,marketHint:'overseas'})));
const topicDisplay=compressFlowTopics(topicEvents);assert.equal(topicDisplay.length,4);assert(!topicDisplay.some(s=>s.relatedKind==='coverage'));assert(topicDisplay.some(s=>s.a.id==='814'));assert.equal(topicDisplay.filter(s=>[s.a,...s.others].some(a=>a.id==='811'||a.id==='812')).length,1);
const retained=topicDisplay.flatMap(s=>[s.a,...s.others]).map(a=>a.id);assert.equal(retained.length,5);assert.equal(new Set(retained).size,5);
console.log('PASS: bilingual flow grouping, Korean dollar units, rolling periods, reversal, exact dates, missing-horizon ambiguity, topic display separates different values, directions and regulatory news');

const compressedPair=(x,y,category)=>compressFlowTopics([make(901,x,category),make(902,y,category)]);
assert.equal(compressedPair('블랙록 미국채 ETF 신규 상장','블랙록 미국채 ETF 출시 안내','신규 상장').length,2,'a manager and broad asset class do not identify one product');
assert.equal(compressedPair('VanEck cuts management fee for bond ETF (EMBX)','VanEck Reduces Management Fee for Emerging Markets Bond ETF (EMBX)','상품·전략').length,1);
assert.equal(compressedPair('KODEX 미국S&P500 ETF 분배금 117원 지급','KODEX 미국S&P500 ETF 분배금 118원 지급','배당·분배').length,2);
assert.equal(compressedPair('SOL 미국배당다우존스 ETF 수익률 1위','SOL 미국배당다우존스 ETF 수익률 26.36%','수급·성과').length,2);
assert.equal(compressedPair('ACE 테슬라밸류체인 ETF 편입 구조 소개','ACE 테슬라밸류체인 ETF 운용 구조 해설','상품·전략').length,2);
assert.equal(compressedPair('신한은행 퇴직연금 ETF 이벤트','신한은행 퇴직연금 ETF 매수하면 치킨 추첨','마케팅').length,2);
assert.equal(compressedPair('ACE 테슬라 ETF 출시','ACE 엔비디아 ETF 출시','신규 상장').length,2,'different named products stay separate');
assert.equal(compressedPair('금융위 레버리지 ETF 규제 변경','금감원 레버리지 ETF 규제 강화','제도·시장').length,2,'high-priority policy reports remain visible');
assert.equal(compressedPair('ACE 테슬라 ETF 청산','ACE 테슬라 ETF 거래정지','제도·시장').length,2);
const selectedCoverage=compressedPair('SOL 미국배당다우존스 ETF 수익률 1위','SOL 미국배당다우존스 ETF 1년 수익률 26.36%','수급·성과');
assert.equal(selectedCoverage.length,2,'a rank and a return cannot be assumed to be one announcement');assert.equal(selectedCoverage[0].others.length,0);assert(!('topicEvents' in selectedCoverage[0]),'no nested collection of event cards');
console.log('PASS: one event resolver for launch/fees; distinct payouts, measurements, commentary and campaigns retained');
assert.equal(pair('Bitcoin ETFs add $137M, pushing October back into the green','U.S. Bitcoin spot ETFs recorded $137.3M in net inflows on October 28').length,1,'flow action aliases join the same numeric event');

const bondArticles=[
 make(1001,"삼성운용 'KODEX 미국10년국채액티브(H)'ETF 순자산 2000억 돌파",'수급·성과').a,
 make(1002,'삼성자산운용, 미국 10년 국채 ETF 순자산 2000억원 돌파','수급·성과').a,
 make(1003,"삼성자산운용 'KODEX 미국10년국채 ETF', 순자산 2000억 돌파",'수급·성과').a,
 make(1004,'삼성자산운용, 美 10년 국채 ETF 순자산 2천억원 돌파','수급·성과').a,
 make(1005,'KODEX 미국 10년 국채 액티브(H) ETF 순자산 0.2조원 돌파','수급·성과').a
];
bondArticles[0]={...bondArticles[0],summary:'본문으로 검증한 상품과 순자산 수치입니다.',summaryKind:'summary'};
const bonds=compressFlowTopics(groupStories(bondArticles));assert.equal(bonds.length,1);assert.equal(bonds[0].a.id,'1001');assert.equal(bonds[0].others.length,4);assert.equal(new Set(bonds.flatMap(s=>[s.a,...s.others]).map(a=>a.id)).size,5);
for(const title of ["KODEX 미국10년국채액티브(UH) ETF 순자산 2000억 돌파","ACE 미국10년국채액티브(H) ETF 순자산 2000억 돌파","KODEX 미국30년국채액티브(H) ETF 순자산 2000억 돌파","KODEX 미국10년국채액티브(H) ETF 순자산 3000억 돌파","KODEX 미국10년국채액티브(H) ETF 개인 순매수 2000억 돌파","KODEX 미국10년국채선물 ETF 순자산 2000억 돌파"]){assert.equal(compressFlowTopics(groupStories([bondArticles[0],make(1010,title,'수급·성과').a])).length,2,title)}
const unhedged=make(1020,'KODEX 미국10년국채액티브(UH) ETF 순자산 2000억 돌파','수급·성과').a;
assert.equal(compressFlowTopics(groupStories([bondArticles[0],unhedged,bondArticles[1]])).length,3,'an unspecified hedge cannot bridge two named variants');
assert.equal(compressFlowTopics(groupStories([bondArticles[0],{...bondArticles[1],date:'2026-10-30',published:'2026-10-30T00:00:00Z'}])).length,2,'separate dated milestones');
console.log('PASS: generic Korean Treasury AUM aliases resolve from unique nearby fund evidence; verified representative retained; H/UH ambiguity, issuer/tenor/amount/metric/instrument/date boundaries preserved');

assert.equal(compressFlowTopics(groupStories([bondArticles[0],make(1030,'삼성운용 KODEX 미국10년국채 ETF 순자산 2천억원','수급·성과').a])).length,1,'snapshot title can join an unambiguous adjacent milestone even if the action word is omitted');

for(const title of ['KODEX 미국10년국채액티브(H) ETF 순자산 2000억 달러 돌파','KODEX 미국10년국채액티브(H) ETF 순자산 2000억원 돌파 목표','KODEX 미국10년국채액티브(H) ETF 순자산 2000억원 돌파…다른 상품과 비교'])assert.equal(groupStories([bondArticles[0],make(1040,title,'수급·성과').a]).length,2,'currency, forward targets and distinct analysis must not be inferred as the same event');

const verifiedBond={...bondArticles[0],summary:'삼성운용은 KODEX 미국10년국채액티브(H) 순자산이 2041억원이라고 밝혔다.',summaryKind:'summary'};
const preciseBond=make(1050,'삼성운용 美 10년물 국채 ETF, 순자산 2041억원','수급·성과').a;
assert.equal(compressFlowTopics(groupStories([verifiedBond,preciseBond])).length,1,'verified body explicitly connects milestone threshold and precise AUM');
assert.equal(compressFlowTopics(groupStories([bondArticles[0],preciseBond])).length,2,'no numeric approximation without verified evidence');
assert.equal(compressFlowTopics(groupStories([{...verifiedBond,summaryKind:'title_translation'},preciseBond])).length,2,'a title translation is not body evidence for a new amount');

const performanceAnchor={...make(901,'KB운용, 美 고배당 ETF 상장 이후 수익률 17%대','수급·성과').a,summary:'RISE 미국고배당다우존스TOP10 ETF가 상장 이후 17.10% 수익률을 기록했다. 누적 분배금은 370원이다.',summaryKind:'summary'};
const performanceReports=[
 'KB운용, 미국 고배당 ETF 수익률 17% 기록',
 'KB운용, AI 기술주 쏠림 부담에 고배당 ETF 주목…상장 후 수익률 17%',
 'KB자산운용 고배당 ETF, 상장 후 17.1% 수익…누적 분배금 370원',
 'KB자산운용, 美고배당 ETF 수익률 17%…11개월간 분배금 370원 지급',
 "KB자산운용, '미국고배당다우존스TOP10' ETF 배당투자 주목"
].map((t,i)=>make(902+i,t,i<2?'수급·성과':'배당·분배').a);
const groupedPerformance=groupStories([...performanceReports,performanceAnchor]);
assert.equal(groupedPerformance.length,1);assert.equal(groupedPerformance[0].a.id,performanceAnchor.id);assert.equal(groupedPerformance[0].others.length,5);
for(const t of [
 'KB운용 RISE 미국고배당다우존스TOP10 ETF 1개월 수익률 17.1%',
 'KB운용 RISE 미국고배당다우존스TOP10 ETF 상장 후 수익률 18.1%',
 'KB운용 RISE 미국고배당다우존스TOP10 ETF 상장 후 수익률 17.1% 누적 분배금 400원',
 'KB운용 RISE 미국배당100 ETF 상장 후 수익률 17.1%'
])assert.equal(groupStories([performanceAnchor,make(920,t,'수급·성과').a]).length,2,t);
console.log('PASS: product performance announcement aliases across categories, rounded returns, verified representative, separate products/periods/returns/payouts');

const flowAnchor={...make(1100,"[금융 HOT 뉴스] 삼성운용 '커버드콜 ETF', 개인 순매수 3조2047억 기록",'수급·성과').a,summary:'삼성운용은 KODEX 200타겟위클리커버드콜의 연초 이후 개인 누적 순매수가 3조2047억원이라고 밝혔다. 최근 한 달 유입은 4811억원, 순자산은 4조7757억원이다.',summaryKind:'summary'};
const flowAliases=[
 '삼성자산운용, KODEX 커버드콜 ETF 순자산 4조7000억 돌파...올해 개인 순매수 1위',
 '삼성 KODEX 200타겟위클리커버드콜, 커버드콜 ETF 중 연초이후 개인순매수 1위…3조 돌파',
 '삼성 KODEX 200타겟위클리커버드콜, 커버드콜 ETF 중 연초이후 개인순매수 1위',
 '삼성 KODEX 커버드콜 ETF, 개인 순매수 3조원 돌파…국내 1위',
 '삼성운용 커버드콜 ETF, 올해 개인 자금 3조원 유입',
 '삼성운용 "KODEX 200타겟위클리, 커버드콜ETF 중 개인 매수 1위"',
].map((t,i)=>make(1101+i,t,'수급·성과').a);
for(const items of [[flowAnchor,...flowAliases],[...flowAliases,flowAnchor],[...flowAliases].reverse().concat(flowAnchor)]){
 const groups=compressFlowTopics(groupStories(items));assert.equal(groups.length,1);assert.equal(groups[0].a.id,flowAnchor.id);assert.equal(groups[0].others.length,6);
 assert.equal(new Set(groups.flatMap(s=>[s.a,...s.others]).map(a=>a.id)).size,7);
}
const {fundFlowAnnouncementKeys}=await import(flowAnnouncementURL);
for(const title of [
 '삼성운용 KODEX 200커버드콜액티브 ETF 올해 개인 순매수 3조원 돌파',
 '미래에셋 TIGER 200타겟위클리커버드콜 ETF 개인 순매수 3조원 돌파',
 '삼성운용 KODEX 미국나스닥100커버드콜 ETF 개인 순매수 3조원 돌파',
 '삼성운용 KODEX 200타겟위클리커버드콜 ETF 하루 개인 순매수 3조원 돌파',
 '삼성운용 KODEX 200타겟위클리커버드콜 ETF 최근 한 달 개인 순매수 3조원 돌파',
 '삼성운용 KODEX 200타겟위클리커버드콜 ETF 올해 개인 순매수 4조원 돌파',
 '삼성운용 KODEX 200타겟위클리커버드콜 ETF 올해 개인 순매수 3조1000억원 기록',
 '삼성운용 KODEX 200타겟위클리커버드콜 ETF 올해 개인 순매수 3조달러 돌파',
 '삼성운용 KODEX 커버드콜 ETF 순매도 3조원',
]){const other=make(1120,title,'수급·성과').a;assert(!fundFlowAnnouncementKeys([flowAnchor,other]).has(other.id),title)}
const nextDay={...flowAliases[0],date:'2026-10-30',published:'2026-10-30T00:00:00Z'};
assert(!fundFlowAnnouncementKeys([flowAnchor,nextDay]).has(nextDay.id));
const translated={...flowAnchor,summaryKind:'title_translation'};
assert.equal(fundFlowAnnouncementKeys([translated,...flowAliases]).size,0,'a translated title is not body evidence');
const competing={...flowAnchor,id:'competing',summary:flowAnchor.summary.replaceAll('200타겟위클리커버드콜','200커버드콜액티브')};
assert(!fundFlowAnnouncementKeys([flowAnchor,competing,flowAliases[0]]).has(flowAliases[0].id),'a generic issuer headline cannot bridge competing products');
console.log('PASS: verified fund announcement unifies flow/AUM/rank and shortened names; representative/source retention; product, period, amount, currency and ambiguity guards');

const launchAnchor={...make('launch-anchor','한국거래소, KB자산운용 채권·미국주식 ETF 2종 17일 신규상장','신규 상장').a,date:'2026-11-15',published:'2026-11-15T03:51:18Z',summary:'11월 13일 거래소 발표에 따르면 RISE 27-11 회사채(AA-이상)액티브와 미국초대형주TOP10이 17일 상장 예정이다. 각각 2027년 만기 우량채권과 미국 시총 상위 10종목에 투자한다.',summaryKind:'summary'};
const launchAliases=["'RISE 미국초대형주TOP10' 등 ETF 2종 오는 17일 신규 상장",'KB운용, 회사채·美 대형주 투자 ETF 2종 출시','거래소, KB자산운용 ETF 2종 17일 신규 상장','KB운용, 만기형 회사채·미국 초대형주 ETF 2종 상장','美 대형주부터 우량채권까지…RISE ETF 2종목 출격'].map((title,i)=>({...make('launch-'+i,title,i===3?'상품·전략':'신규 상장').a,date:'2026-11-13',published:'2026-11-13T07:00:00Z'}));
for(const rows of [[launchAnchor,...launchAliases],[...launchAliases,launchAnchor],[...launchAliases].reverse().concat(launchAnchor)]){
 const grouped=groupStories(rows);assert.equal(grouped.length,1);assert.equal(grouped[0].a.id,launchAnchor.id);assert.equal(grouped[0].others.length,5);
}
for(const title of ['KB운용, 회사채·미국주식 ETF 2종 18일 신규 상장','삼성운용, 회사채·미국주식 ETF 2종 17일 신규 상장','KB운용, 회사채·미국주식 ETF 3종 17일 신규 상장',"'RISE 미국반도체TOP10' 등 ETF 2종 오는 17일 신규 상장",'KB운용, 커버드콜 ETF 2종 17일 신규 상장','KB운용, 회사채·미국주식 ETF 2종 출시 연기'])assert.equal(groupStories([launchAnchor,{...launchAliases[0],title}]).length,2,title);
const otherLaunch={...launchAnchor,id:'other-launch',url:'https://example.com/other-launch',title:launchAnchor.title.replace('17일','18일'),summary:launchAnchor.summary.replace('17일','18일')};
assert.equal(groupStories([launchAnchor,otherLaunch,launchAliases[1]]).length,3,'unknown-date coverage must not bridge two launch dates');
console.log('PASS: verified multi-fund launch, issuer/product aliases, weekend syndication, summary representative, date/product/count conflicts and ambiguity');

const mixedAnchor={...make('mixed-anchor','한투운용 ACE 미국지수 채권혼합 ETF, 연초 이후 자금 1조 원 유입','수급·성과').a,summary:'11월 13일 기준 ACE 미국 대표지수 채권혼합 ETF 2종의 연초 이후 유입액은 1조39억 원이다. S&P500형에 5,492억 원, 나스닥100형에 4,547억 원이 유입됐다.',summaryKind:'summary'};
const mixedTitles=[
 '한투운용, 미국 대표지수 채권혼합형 ETF 2종 올해 자금유입액 1조원 돌파',
 "'ACE 美 대표지수 채권혼합형 ETF 2종' 올해 자금 유입액 1조원 돌파",
 '한투운용, ACE 미국 대표지수 채권혼합 ETF 2종에 1조원 유입',
 '한투운용, 美대표지수 채권혼합형 ETF에 연초 이후 1조원 유입',
 '한투운용 미국채혼합형 ETF 2종, 연초 이후 순유입 1조 돌파',
 '한투운용, 미국지수·채권혼합 ETF 2종에 1조원 유입',
 '한투운용 ACE 미국 대표지수 채권혼합 ETF 2종 올해 1조39억원 유입'
].map((title,i)=>make('mixed-'+i,title,'수급·성과').a);
for(const rows of [[mixedAnchor,...mixedTitles],[...mixedTitles,mixedAnchor],[...mixedTitles].reverse().concat(mixedAnchor)]){
 const groups=groupStories(rows);assert.equal(groups.length,1);assert.equal(groups[0].a.id,mixedAnchor.id);assert.equal(groups[0].others.length,mixedTitles.length);
}
for(const title of [
 '한투운용 ACE 미국 대표지수 채권혼합 ETF 2종 하루 자금 1조원 유입',
 '한투운용 ACE 미국 대표지수 채권혼합 ETF 2종 올해 2조원 유입',
 '한투운용 ACE 미국 대표지수 채권혼합 ETF 3종 올해 1조원 유입',
 '한투운용 ACE 미국 S&P500 채권혼합 ETF 올해 1조원 유입',
 '삼성운용 미국 대표지수 채권혼합 ETF 2종 올해 1조원 유입',
 '한투운용 ACE 미국 대표지수 채권혼합 ETF 2종 올해 1조달러 유입',
 '한투운용 ACE 미국 대표지수 채권혼합 ETF 2종 올해 순자산 1조원',
]){const keys=fundFlowAnnouncementKeys([mixedAnchor,make('mixed-conflict',title,'수급·성과').a]);assert.notEqual(keys.get('mixed-conflict'),keys.get(mixedAnchor.id),title);}
console.log('PASS: aggregate index/bond flows, issuer and title aliases, exact verified amount, summary representative, source retention, metric/product/currency/period guards');
const {category:classifyCategory}=await import(classifyURL);
for(const title of ['"나스닥100에 우주·반도체까지"…우리운용, 혁신 ETF 펀드 출시',"우리운용, '나스닥100 ETF+혁신 트렌드 ETF' 담는 펀드 출시"]){assert.equal(classifyCategory(title),'상품·전략')}
assert.equal(classifyCategory('우리운용, 반도체 ETF 신규 상장'),'신규 상장');
console.log('PASS: ETF-investing fund launches use product/strategy; actual ETF listings remain listings');


// One announcement, several headline aliases: preserve every source and prefer
// the verified summary, regardless of incoming importance/time order.
const announcementArticle=(id,title,summary='',category='상품·전략')=>({...make(id,title,category).a,date:'2026-11-17',published:'2026-11-17T02:00:00Z',...(summary?{summary,summaryKind:'summary'}:{})});
const announcementFixture=[
 announcementArticle('ann1','미래에셋운용, TIGER 액티브 커버드콜 ETF 순자산 4조 돌파','순자산 4조917억원 돌파·국내 액티브 커버드콜 시장 점유율 52%. TIGER ETF 4종 합산, 연초 이후 개인 누적 순매수 3조467억원.','수급·성과'),
 announcementArticle('ann2','미래에셋자산운용, 액티브 커버드콜 ETF 합산 순자산 4조원 기록','','수급·성과'),
 announcementArticle('ann3','KB운용, 美 초대형 10개 기업 투자 ETF 등 2종 출시','미국 초대형주·만기 회사채 ETF 2종, 11/17 상장. RISE 미국초대형주TOP10: 미국 시총 상위 10개 기업 투자. RISE 27-11 회사채(AA-이상)액티브: 2027년 10~12월 만기 우량 회사채 투자.','신규 상장'),
 announcementArticle('ann4',"'RISE 미국초대형주TOP10 ETF' 출시…美 시총 상위 10개 기업 투자",'','신규 상장'),
 announcementArticle('ann5','한투운용, ACE 글로벌반도체TOP4 Plus ETF 리밸런싱 진행'),
 announcementArticle('ann6','한투운용 ACE 글로벌반도체 ETF 리밸런싱…삼전 늘리고 SK하닉 줄이고'),
 announcementArticle('ann7','한투운용 반도체 ETF 리밸런싱…삼전 늘리고 하닉 줄여','삼성전자 비중 확대(3.43%→19.75%)·SK하이닉스 축소(17.58%→3.29%). ACE 글로벌반도체TOP4 Plus의 11/5 정기 리밸런싱, 편입·제외 없이 비중 조정.'),
];
for(const input of [announcementFixture,[...announcementFixture].reverse()]){
 const groups=groupStories(input);assert.equal(groups.length,3);assert.deepEqual(groups.map(g=>g.others.length+1).sort(),[2,2,3]);
 assert(groups.every(g=>g.a.summaryKind==='summary'));assert.equal(new Set(groups.flatMap(g=>[g.a,...g.others]).map(a=>a.id)).size,7);
}
const separateAnnouncements=[
 announcementArticle('ann8','미래에셋운용, 액티브 커버드콜 ETF 3종 순자산 4조 돌파'),
 announcementArticle('ann9','미래에셋운용, TIGER 배당커버드콜 ETF 순자산 4조 돌파'),
 announcementArticle('ann10','미래에셋운용, 액티브 커버드콜 ETF 순자산 5조 돌파'),
 announcementArticle('ann11',"'RISE 미국초대형주TOP20 ETF' 신규 상장"),
 announcementArticle('ann12','한투운용, ACE 코리아반도체TOP4 ETF 리밸런싱 진행'),
 announcementArticle('ann13','한투운용 반도체 ETF 리밸런싱…삼전 줄이고 하닉 늘리고'),
 {...announcementFixture[5],id:'ann14',date:'2026-11-18',published:'2026-11-18T02:00:00Z'},
];
const checked=groupStories([...announcementFixture,...separateAnnouncements]);
for(const a of separateAnnouncements)assert(!checked.some(g=>[g.a,...g.others].some(x=>x.id===a.id)&&[g.a,...g.others].some(x=>['ann1','ann3','ann7'].includes(x.id))));
const digestURL=url(fs.readFileSync('lib/digest.ts','utf8'));const {summaryPoints}=await import(digestURL);
assert.deepEqual(summaryPoints('순자산 4조917억원 돌파. 연초 순매수 3조467억원 기록.'),['순자산 4조917억원 돌파','연초 순매수 3조467억원 기록']);
assert.deepEqual(summaryPoints('시장 점유율은 52%이다. ETF 2종을 상장했다.'),['시장 점유율은 52%','ETF 2종을 상장']);
assert.deepEqual(summaryPoints('본문 발췌: ETF 2종을 상장했다.'),['본문 발췌: ETF 2종을 상장했다']);
console.log('PASS: seven headline aliases compress to three verified announcements; count/product/value/direction/date guards; concise fact bullets preserve figures');

const shareAlias=announcementArticle('ann15','미래에셋운용, 액티브 커버드콜 ETF 시장 52% 점유…자금 유입 절반 흡수');
assert.equal(groupStories([...announcementFixture,shareAlias]).length,3);
const otherShare=announcementArticle('ann16','미래에셋운용, 액티브 커버드콜 ETF 시장 53% 점유');
assert(!groupStories([...announcementFixture,otherShare]).some(g=>[g.a,...g.others].some(a=>a.id==='ann1')&&[g.a,...g.others].some(a=>a.id==='ann16')));
console.log('PASS: verified aggregate market-share alias; different percentage remains separate');

// Morning editions contain syndicated headlines on both sides of midnight.
const morning=(i,title,extra={})=>({...make(i,title,'수급·성과').a,date:'2026-11-18',published:'2026-11-18T01:30:00Z',...extra});
const parking=[
 morning(1901,"증시 변동성에 '달러 파킹' 인기…삼성 '미국머니마켓 ETF' 1조 돌파",{summaryKind:'summary',summary:'KODEX 미국머니마켓액티브 순자산 1조474억원으로 1조원 돌파.'}),
 morning(1902,'삼성자산운용, KODEX 미국머니마켓액티브 ETF 순자산 1조 돌파'),
 morning(1903,'삼성자산운용, 증시 변동성에 달러 파킹형 ETF 부각… 순자산 1조원 돌파'),
 morning(1904,"삼성운용 '미국머니마켓 ETF', 상장 1년 6개월 만에 순자산 1조원 돌파",{date:'2026-11-19',published:'2026-11-18T20:24:00Z'}),
 morning(1905,'삼성운용 미국머니마켓 ETF, 출시 1년 반 만에 1조원')];
assert.equal(groupStories(parking).length,1);
assert.equal(groupStories([...parking].reverse()).length,1);
assert.equal(groupStories(parking)[0].a.id,'1901');
for(const different of [
 morning(1910,'삼성운용 미국머니마켓 ETF 순자산 2조원 돌파'),
 morning(1911,'삼성운용 미국머니마켓 ETF 순자산 1조원 돌파',{date:'2026-11-20',published:'2026-11-20T01:30:00Z'}),
 morning(1912,'삼성운용 미국머니마켓 ETF 순유입 1조원 돌파')
])assert.equal(groupStories([parking[0],different]).length,2);
const payouts=[
 morning(1920,'한투운용, ACE 고배당주 ETF 26일까지 매수 시 특별배당 반영',{summaryKind:'summary',summary:'ACE 고배당주Plus커버드콜액티브 11월 분배금에 삼성전자 특별배당 반영.'}),
 morning(1921,'한투운용, ACE 고배당주Plus커버드콜액티브 ETF 11월 분배에 삼전 특별배당 반영'),
 morning(1922,"한투운용, 고배당주 커버드콜 ETF 분배금에 삼성전자 특별배당 반영")];
assert.equal(groupStories(payouts).length,1);
assert.equal(groupStories([...payouts].reverse()).length,1);
assert.equal(groupStories([payouts[0],morning(1923,'한투운용 ACE 고배당주 ETF 11월 분배금 지급')]).length,2);
assert.equal(groupStories([payouts[0],morning(1924,'한투운용 ACE 고배당주Plus커버드콜액티브 ETF 분배금 중단')]).length,2);
const classify=await import(classifyURL);
assert(!classify.isNewListing(parking[4].title));
assert.equal(classify.category('[2026 ETF 어워즈] 넥스트 리더는 하나운용…3년 만에 순자산 4조 돌파'),'마케팅');
console.log('PASS: money-market milestone and verified special-payout aliases; midnight copies, amount, metric, date and distinct-product guards; retrospective launch and awards classification');

for(const title of ["앤트로픽 상장 D-1…국내 ETF 누가 먼저 담나 경쟁 본격화","[미국 ETF 히든 챔피언] 엔비디아 낮추고 AI 병목만 집중 베팅","[ETF 시황] 휴머노이드 ETF 10%↑ vs SK하이닉스 인버스 8%↓"]){
 assert(importanceForTest(title)>=20&&importanceForTest(title)<35);
}
assert.equal(insightKind({title:'매일 ETF 소식 모음'}),'');
console.log('PASS: IPO exposure and ETF strategy comparisons receive modest, non-stacked reading signals without changing the ten-story cap');

assert.equal(briefStories(groupStories(parking)).length,1,'A checked representative with a shorter title must retain its grouped AUM signal');
console.log('PASS: verified representative retains the strongest importance signal from its same-event coverage');

// November 24: syndicated releases must resolve independently of title wording.
const nov24=(id,title,extra={})=>({...make(id,title,'상품·전략').a,date:'2026-11-23',published:'2026-11-23T10:00:00Z',...extra});
const llmAnchor=nov24('llm-anchor',"미래에셋, 앤트로픽 등 순수 LLM 기업 투자 '글로벌LLM액티브 ETF' 상장",{summaryKind:'summary',summary:'TIGER 글로벌LLM액티브 11/24 상장 예정.'});
const nov24Titles=[
 '미래에셋운용, 앤트로픽·오픈AI 등 LLM 겨냥한 ETF 24일 출시',
 '앤트로픽에 25% 투자…미래운용, LLM 집중 ETF 출시 : 금융',
 '우리자산운용, 한국부동산TOP3플러스 ETF 특별분배',
 "우리자산운용, 'WON 한국부동산TOP3플러스 ETF' 11월 특별분배",
 "우리자산운용, 'WON 한국부동산TOP3플러스 ETF' 특별분배",
 '우리자산운용, WON 한국부동산TOP3플러스 ETF 이달 특별분배 실시'
];
const nov24Rows=nov24Titles.map((t,i)=>nov24('nov24-'+i,t));
for(const input of [[...nov24Rows,llmAnchor],[llmAnchor,...nov24Rows].reverse()]){
 const groups=groupStories(input);assert.equal(groups.length,2);
 assert.deepEqual(groups.map(s=>1+s.others.length).sort(),[3,4]);
}
for(const title of ['우리운용, WON 한국부동산TOP3플러스 ETF 12월 특별분배','우리운용, WON 한국부동산TOP3플러스 ETF 분배금 삭감','우리운용, WON 한국부동산TOP2플러스 ETF 특별분배']){
 assert.equal(groupStories([nov24Rows[2],nov24('different',title)]).length,2);
}
for(const title of ['미래운용, LLM ETF 25일 출시','미래운용, LLM 레버리지 ETF 출시','미래운용, LLM ETF 출시 연기']){
 assert.equal(groupStories([llmAnchor,nov24('different',title)]).length,2);
}
const actualEdition=process.env.NEWS_EDITION_FIXTURE;
if(actualEdition){
 const articles=JSON.parse(fs.readFileSync(actualEdition,'utf8')).articles;
 const grouped=groupStories(articles);
 const matching=(re)=>grouped.filter(s=>[s.a,...s.others].some(a=>re.test(a.title)));
 assert.equal(matching(/한국부동산TOP3플러스/).length,1);
 const llmGroups=matching(/미래(?:에셋(?:자산)?운용|운용).*LLM.*ETF.*(?:출시|상장)|앤트로픽에 25% 투자…미래운용/).filter(s=>![s.a,...s.others].some(a=>/이모저모|한화.*미래에셋/.test(a.title)));
 assert.equal(llmGroups.length,1);
 console.log('LIVE EDITION: '+articles.length+' articles, '+grouped.length+' issues; payout '+(matching(/한국부동산TOP3플러스/)[0].others.length+1)+' reports, LLM '+(llmGroups[0].others.length+1)+' reports');
}
console.log('PASS: November 24 release aliases, reversed input, all sources retained; different products, payout months and launch dates stay separate');

const syndication=(...args)=>{const row=make(...args);return {...row,a:{...row.a,date:'2026-11-24',published:'2026-11-24T02:00:00Z'}}};
const infraAnchor={...syndication('infra-anchor',"한화자산운용, 'PLUS 글로벌AI병목인프라액티브' ETF 신규 상장",'신규 상장').a,
 summary:'PLUS 글로벌AI병목인프라액티브 11/24 상장. 버티브 13.5%·루멘텀 12.5%·블룸에너지 11.5% 편입, 발전·냉각·광통신 등 5개 인프라 분야 투자.',summaryKind:'summary'};
const infraAliases=[
 '한화운용, PLUS 글로벌AI병목인프라액티브 ETF 신규 상장...AI 데이터센터 투자',
 '한화운용, 인공지능(AI) 데이터센터 병목 투자 ETF 신규 상장',
 "한화자산운용, '글로벌AI병목인프라액티브' ETF 상장...전력·냉각·광통신 투자",
 '반도체 대신 전력·냉각·광통신…한화운용, AI 인프라 ETF 상장',
 '한화운용, 전력·냉각·광통신 담은 ‘AI병목인프라 ETF’ 상장',
 '한화운용, AI 데이터센터 인프라 ETF 24일 상장 : 금융',
 "AI 데이터센터 '병목'에 투자…한화운용, 글로벌 인프라 ETF 상장",
].map((t,i)=>syndication('infra-'+i,t,i<2?'신규 상장':'상품·전략').a);
const additionTitles=[
 "삼성운용, 'KODEX 미국AI에이전트액티브' ETF에 앤트로픽 편입",
 "삼성자산운용, '미국AI에이전트액티브' ETF에 앤트로픽 편입",
 "삼성자산운용, '미국AI에이전트액티브 ETF'에 앤트로픽 담았다",
 '삼성자산운용, 美 상장 앤트로픽 ETF에 19.4% 편입',
 '삼성자산운용, 미국 AI에이전트 ETF에 앤트로픽 상장 이틀 만에 19.4% 편입',
 '삼성운용 ETF, 엔트로픽 상장 직후 담았다...편입 비중 19.4%',
].map((t,i)=>syndication('addition-'+i,t,'상품·전략').a);
const comparison=syndication('comparison','[마켓H] 앤트로픽 상장에 엇갈린 ETF 전략…삼성 늘리고 KB는 줄여','상품·전략').a;
for(const input of [[...infraAliases,infraAnchor,...additionTitles,comparison],[comparison,...additionTitles,infraAnchor,...infraAliases].reverse()]){
 const groups=compressStoryCoverageForTest(input);
 assert.equal(groups.length,3);
 const infra=groups.find(s=>s.a.id===infraAnchor.id);assert(infra);assert.equal(infra.others.length,infraAliases.length);
 assert.equal(groups.filter(s=>[s.a,...s.others].some(a=>a.id==='addition-0')).length,1);
 assert.equal(groups.find(s=>[s.a,...s.others].some(a=>a.id==='addition-0')).others.length,additionTitles.length-1);
 assert(groups.some(s=>s.a.id===comparison.id&&s.others.length===0));
 assert.equal(new Set(groups.flatMap(s=>[s.a,...s.others]).map(a=>a.id)).size,input.length);
}
function compressStoryCoverageForTest(input){return compressFlowTopics(groupStories(input));}
for(const title of [
 "한화운용, 'PLUS 미국AI전력인프라액티브' ETF 신규 상장",
 '한화운용, AI 데이터센터 인프라 ETF 25일 상장',
 '한화운용, AI 데이터센터 인프라 ETF 신규 상장 연기',
 '한화운용, AI 데이터센터 인프라 ETF 레버리지 출시',
])assert.equal(groupStories([infraAnchor,syndication('infra-other',title,'신규 상장').a]).length,2,title);
const competingInfra={...infraAnchor,id:'infra-competitor',url:'https://example.com/infra-competitor',title:infraAnchor.title.replace('글로벌','미국'),summary:infraAnchor.summary.replace('글로벌','미국')};
assert.equal(groupStories([infraAnchor,competingInfra,infraAliases[1]]).length,3,'a generic launch cannot bridge two compatible named products');
for(const title of [
 '삼성운용, KODEX 미국AI반도체액티브 ETF에 앤트로픽 편입',
 '삼성운용, 미국AI에이전트액티브 ETF 앤트로픽 비중 축소',
 '삼성운용, 美 AI ETF에 앤트로픽 20.4% 편입',
])assert.equal(groupStories([...additionTitles,syndication('addition-other',title,'상품·전략').a]).length>=2,true,title);
const competingAddition={...additionTitles[0],id:'addition-competitor',url:'https://example.com/addition-competitor',title:additionTitles[0].title.replace('미국AI에이전트','글로벌AI에이전트')};
const ambiguousAddition=groupStories([additionTitles[0],competingAddition,additionTitles[3]]);
assert.equal(ambiguousAddition.length,3,'generic constituent addition cannot select an arbitrary fund');
const recentFixture=process.env.NEWS_SYNDICATION_FIXTURE;
if(recentFixture){
 const articles=JSON.parse(fs.readFileSync(recentFixture,'utf8')).articles;
 for(const input of [articles,[...articles].reverse(),[...articles].sort(compareImportance)]){
  const groups=compressStoryCoverageForTest(input);
  const infra=groups.filter(s=>[s.a,...s.others].some(a=>a.id==='35c870b6317bbdd730129498a4b5949def631b915b3e253931a0791d6fa6d1eb'));
  assert.equal(infra.length,1);assert.equal(infra[0].a.summaryKind,'summary');assert.equal(infra[0].others.length,16);
  const samsung=groups.filter(s=>[s.a,...s.others].some(a=>a.id==='af0df20416474bfb37aac52d8aef7d417f4f5087b57fe5054bef3e35e6eccb31'));
  assert.equal(samsung.length,1);assert.equal(samsung[0].others.length,11);
  assert(!samsung[0].others.some(a=>a.id==='bd93fe535cfea1945e77979dd6917384cf7c0f9648468244df8ff9e951f05f5f'));
  const before=new Set(articles.map(a=>a.url)),after=new Set(groups.flatMap(s=>[s.a,...s.others]).map(a=>a.url));assert.deepEqual(after,before);
 }
 console.log('LIVE EDITION: 17 infrastructure launch reports and 12 constituent-addition reports each appear once; all source URLs and strategy comparisons retained across three sort orders');
}
console.log('PASS: single-fund launch and constituent-addition syndication, quoted/brandless/descriptive titles, verified representative, ambiguous products, dates, weights and comparisons');

const cashArticle=(id,title,extra={})=>({...make(id,title,'수급·성과').a,date:'2026-11-25',published:'2026-11-25T02:00:00Z',...extra});
const cashAnchor=cashArticle('cash-anchor','삼성운용, KODEX 머니마켓액티브 ETF, 이달 개인 순매수 1000억 돌파',{
 summary:'KODEX 머니마켓액티브, 11/25 발표 기준 11월 개인 누적 순매수 1,296억원. 순자산 12조6,911억원으로 전체 ETF 3위, 초단기 채권·우량 CP 등에 분산 투자.',summaryKind:'summary'});
const cashAliases=[
 '삼성 KODEX 머니마켓액티브 ETF, 이달 개인 순매수 1천억 돌파',
 '증시 변동성에 파킹형 ETF로 뭉칫돈…KODEX 순매수 1296억 원',
 '삼성자산운용 KODEX 머니마켓액티브, 11월 개인 순매수 1296억원… 국내 파킹형 ETF 1위',
 '삼성자산운용, KODEX 머니마켓액티브 ETF 개인 순매수 1296억원',
 "삼성자산운용, '머니마켓액티브 ETF' 11월 개인 순매수 1000억 돌파",
 'KODEX 머니마켓액티브, 순자산 12조…전체 ETF 중 3위',
 '삼성 KODEX 머니마켓액티브, 이달 파킹형 ETF 개인 순매수 선두',
 '삼성자산운용 KODEX 머니마켓액티브, 파킹형 ETF 1위…배경은?',
 'KODEX 머니마켓 ETF, 11월 개인 1296억 순매수',
].map((t,i)=>cashArticle('cash-'+i,t));
const cashOpinion=cashArticle('cash-opinion','[투자의 창] 머니마켓 ETF를 찾는 이유',{category:'상품·전략'});
for(const input of [[...cashAliases,cashAnchor,cashOpinion],[cashAnchor,...cashAliases,cashOpinion].reverse(),[...cashAliases,cashOpinion,cashAnchor].sort(compareImportance)]){
 const groups=compressFlowTopics(groupStories(input));assert.equal(groups.length,2);
 const cash=groups.find(s=>s.a.id===cashAnchor.id);assert(cash);assert.equal(cash.others.length,cashAliases.length);
 assert(groups.some(s=>s.a.id===cashOpinion.id&&s.others.length===0));
 assert.deepEqual(new Set(groups.flatMap(s=>[s.a,...s.others]).map(a=>a.url)),new Set(input.map(a=>a.url)));
}
for(const title of [
 '삼성운용 KODEX 미국머니마켓액티브 ETF 이달 개인 순매수 1296억원',
 '미래에셋 TIGER 머니마켓액티브 ETF 이달 개인 순매수 1296억원',
 '삼성운용 KODEX 머니마켓액티브 ETF 10월 개인 순매수 1296억원',
 '삼성운용 KODEX 머니마켓액티브 ETF 2025년 11월 개인 순매수 1296억원',
 '삼성운용 KODEX 머니마켓액티브 ETF 하루 개인 순매수 1296억원',
 '삼성운용 KODEX 머니마켓액티브 ETF 연초 이후 개인 순매수 1296억원',
 '삼성운용 KODEX 머니마켓액티브 ETF 최근 1개월 개인 순매수 1296억원',
 '삼성운용 KODEX 머니마켓액티브 ETF 이달 기관 순매수 1296억원',
 '삼성운용 KODEX 머니마켓액티브 ETF 이달 순유입 1296억원',
 '삼성운용 KODEX 머니마켓액티브 ETF 이달 개인 순매수 1396억원',
 '삼성운용 KODEX 머니마켓액티브 ETF 이달 개인 순매수 1296억달러',
 '삼성운용 KODEX 머니마켓액티브 ETF 순자산 13조원',
 '삼성운용 KODEX 머니마켓액티브 ETF 순자산 12조…전체 ETF 중 2위',
 '삼성운용 KODEX 머니마켓액티브 ETF 11월24일 기준 개인 순매수 1296억원',
]){
 const other=cashArticle('cash-other',title);
 assert(!fundFlowAnnouncementKeys([cashAnchor,...cashAliases,other]).has(other.id),title);
}
const cashConflict={...cashAnchor,id:'cash-conflict',url:'https://example.com/cash-conflict',summary:cashAnchor.summary.replace('1,296','1,396')};
assert(!fundFlowAnnouncementKeys([cashAnchor,cashConflict,cashAliases[0]]).has(cashAliases[0].id),'a coarse milestone cannot bridge conflicting verified amounts');
const usCash={...cashAnchor,id:'us-cash',url:'https://example.com/us-cash',title:cashAnchor.title.replace('머니마켓','미국머니마켓'),summary:cashAnchor.summary.replace('머니마켓','미국머니마켓')};
assert(!fundFlowAnnouncementKeys([cashAnchor,usCash,cashAliases[1]]).has(cashAliases[1].id),'generic parking flows cannot choose between two matching funds');
const noCashBody={...cashAnchor,summaryKind:'title_translation'};
assert.equal(fundFlowAnnouncementKeys([noCashBody,...cashAliases]).size,0,'title translations do not verify an announcement');
const cashEditionFixture=process.env.NEWS_CASH_FIXTURE;
if(cashEditionFixture){
 const articles=JSON.parse(fs.readFileSync(cashEditionFixture,'utf8')).articles;
 for(const input of [articles,[...articles].reverse(),[...articles].sort(compareImportance)]){
  const groups=compressFlowTopics(groupStories(input));
  const cash=groups.filter(s=>[s.a,...s.others].some(a=>a.id==='e8bf424acc770d72a518b412af631993b384e19e0786977450c704be0735ca07'));
  assert.equal(cash.length,1);assert.equal(cash[0].others.length,11);assert.equal(cash[0].a.summaryKind,'summary');
  assert.equal(groups.filter(s=>[s.a,...s.others].some(a=>/KODEX|삼성/.test(a.title)&&/머니마켓|파킹형/.test(a.title))).length,1);
  assert(groups.some(s=>/투자의 창/.test(s.a.title)&&/머니마켓/.test(s.a.title)));
  assert.deepEqual(new Set(groups.flatMap(s=>[s.a,...s.others]).map(a=>a.url)),new Set(articles.map(a=>a.url)));
 }
 console.log('LIVE EDITION: 12 KODEX money-market reports appear once across three sort orders; verified summary, opinion and every original URL retained');
}
console.log('PASS: verified cash-fund buying/AUM/rank announcements; Korean threshold units, named months, brandless names, investor/metric/currency/date/rank/amount conflicts and ambiguous anchors');

const {category:releaseCategory}=await import(classifyURL);
const {importance:releaseImportance}=await import(rankURL);
for(const title of [
 '키움운용, 코스닥150커버드콜 ETF 11월 분배율 2.52%…5개월 연속 비과세 분배',
 "키움운용, '코스닥150 ETF' 5개월 연속 분배금 비과세",
 "키움운용, '코스닥150커버드콜' ETF 이달 주당 153원 분배",
]){assert.equal(releaseCategory(title),'배당·분배');assert(!releaseImportance({title}).reasons.includes('제도·투자 가능 범위'));}
for(const title of ['금융위, ETF 분배금 비과세 제도 개정','ETF 분배금 과세 기준 변경','ETF 분배금 비과세 세법 개정'])assert.equal(releaseCategory(title),'제도·시장');
const releaseEdition=JSON.parse(fs.readFileSync(process.env.NEWS_RELEASE_FIXTURE||'tests/fixtures/syndication-2026-11-27.json','utf8'));
// Multi-issue roundups remain separate from a single announcement.
const expectedReleaseCounts={...(releaseEdition.expectedReleaseCounts||{payout:9,robot:25,special:11}),robot:25,special:10};
const releaseFixture=releaseEdition.articles.map(a=>({...a,category:releaseCategory(a.title)}));
const representativeIds={payout:'32ecf44fbe7071ac4b1dd9e5282c3e8e75a452245f6767f77f0832a42b839d8d',robot:'ce9f16e1f42f625e7fde40085c939019c5a3ef2e430e25389ad79cb2fec935ba',special:'2fcd8c9d0edd78308cd81f964bdadba4a3666cc92a443ed970a8de56d7839d37'};
for(const input of [releaseFixture,[...releaseFixture].reverse(),[...releaseFixture].sort(compareImportance)]){
 const groups=compressFlowTopics(groupStories(input));
 for(const [kind,id] of Object.entries(representativeIds)){
  const selected=groups.filter(s=>[s.a,...s.others].some(a=>a.id===id));assert.equal(selected.length,1);
  assert.equal(selected[0].others.length+1,expectedReleaseCounts[kind]);
  assert(!/이모저모|금융권|소비자포럼/.test(selected[0].a.title));
  if(kind==='payout'){assert.equal(selected[0].a.summaryKind,'summary');assert.equal(selected[0].a.category,'배당·분배');}
 }
 assert(groups.some(s=>/손실 주의보/.test(s.a.title)));
 assert(groups.some(s=>/휴머노이드.*일평균 거래대금/.test(s.a.title)));
 assert.deepEqual(new Set(groups.flatMap(s=>[s.a,...s.others]).map(a=>a.url)),new Set(input.map(a=>a.url)));
 // Filter after grouping: brand/category/search matches cannot destroy the
 // full edition's product identities or its verified representative.
 for(const query of [/비과세/,/5000/,/분배금 늘린다/]){
  const ids=new Set(input.filter(a=>query.test(a.title)&&!isRoundupTitle(a.title)).map(a=>a.id));
  const shown=groupStories(input).filter(s=>[s.a,...s.others].some(a=>ids.has(a.id)));
  assert.equal(shown.length,1,String(query));
 }
}
const payoutOriginal=releaseFixture.find(a=>a.id===representativeIds.payout);
for(const title of [
 'KIWOOM 코스닥150커버드콜액티브 ETF 12월 분배율 2.52%',
 'KIWOOM 코스닥150커버드콜액티브 ETF 11월 분배율 2.62%',
 'KIWOOM 코스닥150커버드콜액티브 ETF 11월 주당 분배금 154원',
 'KIWOOM 코스닥150커버드콜액티브 ETF 11월 분배금 153원 12월3일 지급',
 'KIWOOM 코스닥150커버드콜액티브 ETF 11월 분배금 지급 중단',
 'KODEX 코스닥150커버드콜액티브 ETF 11월 주당 분배금 153원',
]){
 const other={...payoutOriginal,id:'payout-conflict',url:'https://example.com/payout-conflict',title,summary:undefined,summaryKind:undefined};
 const groups=groupStories([payoutOriginal,other]);assert.equal(groups.length,2,title);
}
const exactRobot=releaseFixture.find(a=>/코리아휴머노이드로봇산업.*5551억/.test(a.title));
for(const title of [
 'TIGER 코리아휴머노이드로봇산업 ETF 하루 개인 순매수 5551억원',
 'TIGER 코리아휴머노이드로봇산업 ETF 올해 개인 순매수 6551억원',
 'TIGER 미국휴머노이드로봇산업 ETF 올해 개인 순매수 5551억원',
 'TIGER 코리아휴머노이드로봇산업 ETF 올해 개인 순매도 5551억원',
]){
 const other={...exactRobot,id:'flow-conflict',url:'https://example.com/flow-conflict',title};
 const keys=releaseEventKeys([exactRobot,other]);assert.notEqual(keys.get(exactRobot.id),keys.get(other.id),title);
}
console.log('LIVE EDITION: '+JSON.stringify(expectedReleaseCounts)+' reports each appear once; clean representatives, tax classification, filter context, every source URL and distinct risks preserved');

// Replay the complete weekend edition in both time orders. Every source stays
// available, while shortened reports resolve to the exact announcement.
const weekend=JSON.parse(fs.readFileSync('tests/fixtures/syndication-2026-11-30.json','utf8')).articles;
for(const ordered of [weekend,[...weekend].reverse(),[...weekend].sort((a,b)=>compareImportance(a,b))]){
 const groups=groupStories(ordered);
 const one=(re,exclude=/$^/)=>{
  const originals=weekend.filter(a=>re.test(a.title)&&!exclude.test(a.title));
  const matches=groups.filter(g=>[g.a,...g.others].some(a=>originals.some(o=>o.id===a.id)));
  assert.equal(matches.length,1,String(re));
  for(const a of originals)assert(matches[0].a.id===a.id||matches[0].others.some(o=>o.id===a.id));
 };
 one(/NH투자증권.*ETF/);
 one(/(?:광고|홍보).*제재|제재.*스페이스X/,/삐딱경제|중징계/);
 one(/(?:SOL|신한).*머니마켓.*(?:순자산|1000억)/);
 one(/한한령.*ETF|KB.*한한령/,/증권가/);
 const retained=new Set(groups.flatMap(g=>[g.a,...g.others]).map(a=>a.url));
 assert.deepEqual(retained,new Set(weekend.map(a=>a.url)));
}
const bulletin=(titles)=>groupStories(titles.map((t,i)=>make(9900+i,t,'제도·시장').a));
assert.equal(bulletin(['금감원, 한투운용 스페이스X ETF 광고 제재 절차 착수','금감원, 한투운용 스페이스X ETF 광고 제재 확정']).length,2);
assert.equal(bulletin(['NH투자증권 THE100리포트 138호 발간…ETF 자산배분 전략','NH투자증권 THE100리포트 139호 발간…ETF 자산배분 전략']).length,2);
assert.equal(bulletin(['신한운용 SOL 머니마켓액티브 ETF 순자산 1000억 돌파','신한운용 SOL 머니마켓액티브 ETF 순자산 2000억 돌파','신한운용 SOL 머니마켓액티브 ETF 순자산 10배로']).length,3);
assert.equal(bulletin(['한국거래소 AI ETF 3종 11월 1일 상장','한국거래소 AI ETF 3종 11월 2일 상장']).length,2);
assert.equal(bulletin(['미래에셋 연금자산 70조 돌파…TIGER ETF','미래에셋 연금자산 73조 돌파…TIGER ETF']).length,2);
console.log('PASS: November 30 full-edition bulletin grouping in three orders, all sources retained; decisions, report issues, launch dates, AUM conflicts separated');

// Replay the full edition that previously filled every briefing slot with the
// same regulator notice. Verify source retention and the actual brief pipeline.
const cautionEdition=JSON.parse(fs.readFileSync('tests/fixtures/syndication-2026-12-02.json','utf8')).articles;
const cautionArticles=cautionEdition.filter(a=>/커버드콜/.test(a.title)&&!/신한|SOL/.test(a.title));
assert.equal(cautionArticles.length,31);
for(const input of [cautionEdition,[...cautionEdition].reverse(),[...cautionEdition].sort(compareImportance)]){
 const groups=compressFlowTopics(groupStories(input));
 const notices=groups.filter(s=>[s.a,...s.others].some(a=>cautionArticles.some(c=>c.id===a.id)));
 assert.equal(notices.length,1,'31 syndicated risk notices must use one card');
 assert.equal(notices[0].others.length,30);
 assert.equal(notices[0].a.summaryKind,'summary','use the verified summary as representative');
 assert.deepEqual(new Set(groups.flatMap(s=>[s.a,...s.others]).map(a=>a.url)),new Set(input.map(a=>a.url)));
 const brief=briefStories(groups);
 assert.equal(brief.filter(s=>[s.a,...s.others].some(a=>cautionArticles.some(c=>c.id===a.id))).length,1);
 assert(brief.some(s=>!cautionArticles.some(c=>c.id===s.a.id)),'other issues must remain in the briefing');
}
const cautionAnchor=cautionArticles.find(a=>a.summaryKind==='summary');
const {bulletinEventKeys}=await import(announcementURL);
const negativeCautions=[
 '금융위, 커버드콜 ETF 높은 분배율 투자 주의 당부',
 '금감원, 레버리지 ETF 원금손실 주의보',
 '금감원, 커버드콜 ETF 불완전판매 제재 확정',
 '금감원, 커버드콜 ETF 분배금 규정 개정…원금손실 주의',
 '금감원, 커버드콜 ETF 투자유의사항 정정 안내',
 '[칼럼] 커버드콜 ETF 높은 분배율과 원금손실 위험',
 'KODEX 200타겟위클리커버드콜 ETF 분배금 지급 중단 위험',
 '금감원, 커버드콜 ETF 11월30일 발표 투자유의사항 안내',
];
for(const [i,title] of negativeCautions.entries()){
 const other={...cautionAnchor,id:'caution-negative-'+i,url:'https://example.com/caution-negative-'+i,title,summary:undefined,summaryKind:undefined};
 assert.equal(groupStories([cautionAnchor,other]).length,2,title);
}
const laterCaution={...cautionAnchor,id:'caution-later',url:'https://example.com/caution-later',date:'2026-12-02',published:'2026-12-02T03:00:00Z',summary:undefined,summaryKind:undefined};
assert.equal(groupStories([cautionAnchor,laterCaution]).length,2,'separate dated notices');
const anonymousCaution={...cautionAnchor,id:'anonymous-caution',title:'커버드콜 ETF, 높은 분배율에도 원금 손실 주의',summary:undefined,summaryKind:undefined};
const fscCaution={...anonymousCaution,id:'fsc-caution',title:'금융위, 커버드콜 ETF 높은 분배율 투자 주의 당부'};
assert(!bulletinEventKeys([cautionAnchor,fscCaution,anonymousCaution]).has(anonymousCaution.id),'missing agency must not bridge competing institutions');
assert.equal(groupStories(cautionArticles,false).length,31,'uncompressed view retains all originals');
console.log('PASS: December 2 full edition: 31 investor-warning reports become one verified card in three orders; original URLs and other brief issues retained; institution, strategy, action, opinion, product, date and ambiguity guards');

const indexLaunchReports=cautionEdition.filter(a=>/미래에셋/.test(a.title)&&/3개지수|3대\s*지수|대표\s*지수\s*3종/.test(a.title));
assert.equal(indexLaunchReports.length,13);
for(const input of [cautionEdition,[...cautionEdition].reverse(),[...cautionEdition].sort(compareImportance)]){
 const groups=compressFlowTopics(groupStories(input));
 const launches=groups.filter(s=>[s.a,...s.others].some(a=>indexLaunchReports.some(c=>c.id===a.id)));
 assert.equal(launches.length,1,'three-index basket launch aliases must occupy one card');
 assert.equal(launches[0].others.length,12);
 assert.equal(launches[0].a.summaryKind,'summary');
 const brief=briefStories(groups);
 assert(!brief.some(s=>isRoundupTitle(s.a.title)),'general roundups must not repeat single-event cards in the brief');
}
console.log('PASS: all 13 three-index basket launch reports use one verified representative; general roundups remain outside the brief');

// Regression coverage for the common resolver, beyond product-specific fixes.
const identity=await import(identityURL);
const generic=(id,title)=>({...make('common-'+id,title,'제도·시장').a,date:'2026-12-02',published:'2026-12-02T00:00:00Z'});
const leverageNotices=[
 generic(1,'금감원, 레버리지 ETF 원금손실 투자 주의 당부'),
 generic(2,'금융감독원 “레버리지 ETF 높은 변동성 유의해야”'),
 generic(3,'레버리지 ETF, 높은 수익률 맹신 금물…원금손실 주의'),
];
assert.equal(groupStories(leverageNotices).length,1,'common notices work for a strategy without a daily exception');
assert.equal(groupStories([...leverageNotices,generic(4,'금융위, 레버리지 ETF 투자 위험 경고')]).length,3,'an anonymous notice cannot bridge competing institutions');
const aliases=[generic(10,'한투운용 ACE 미래산업TOP10 ETF 신규 상장'),generic(11,'한국투자신탁운용, ACE 미래산업TOP10 ETF 첫선')];
assert.equal(groupStories(aliases).length,1,'unknown products use common issuer/product/action evidence');
assert.deepEqual(aliases.map(a=>a.title),['한투운용 ACE 미래산업TOP10 ETF 신규 상장','한국투자신탁운용, ACE 미래산업TOP10 ETF 첫선']);
const tracking=[generic(20,'ACE 미래산업TOP10 ETF 신규 상장'),generic(21,'ACE 미래산업TOP10 ETF 첫선')];
tracking[0].url='https://example.com/article?id=37&utm_source=rss#top';tracking[1].url='https://example.com/article?id=37&utm_source=search';
assert.equal(groupStories(tracking).length,1);assert.equal(groupStories(tracking)[0].others.length,1,'both original source URLs are retained');
assert.notEqual(identity.canonicalArticleUrl('https://example.com/article?id=37'),identity.canonicalArticleUrl('https://example.com/article?id=38'),'meaningful article IDs must survive URL normalization');
const ambiguousReturns=[generic(30,'ACE 아주긴정밀산업미래성장테마TOP10 ETF 1개월 수익률 10%'),generic(31,'ACE 아주긴정밀산업미래성장테마TOP10 ETF 수익률 10%'),generic(32,'ACE 아주긴정밀산업미래성장테마TOP10 ETF 3개월 수익률 10%')];
for(const input of [ambiguousReturns,[...ambiguousReturns].reverse(),[ambiguousReturns[1],ambiguousReturns[0],ambiguousReturns[2]]])assert.equal(groupStories(input).length,3,'a missing period cannot bridge two different return horizons');
const signature=groups=>groups.map(s=>[s.a.id,...s.others.map(a=>a.id).sort()].join('|')).sort();
for(const fixture of [cautionEdition,weekend,releaseFixture]){
 const original=JSON.stringify(fixture);
 const normal=signature(groupStories(fixture));
 assert.deepEqual(signature(groupStories([...fixture].reverse())),normal,'complete memberships and representatives are independent of incoming order');
 assert.deepEqual(signature(groupStories([...fixture].sort(compareImportance))),normal,'importance sort does not change membership');
 assert.equal(JSON.stringify(fixture),original,'grouping must not rewrite stored articles or summaries');
 const grouped=groupStories(fixture);
 assert.deepEqual(signature(compressFlowTopics(grouped)),signature(grouped),'a second display pass cannot merge distinct events');
 assert(grouped.filter(s=>s.others.length).every(s=>s.groupingReasons.length),'each merged event has inspectable matching reasons');
}
console.log('PASS: common multi-strategy warnings, institution ambiguity, new-product aliases, canonical URLs, missing-period bridges, sort-invariant membership/representatives, idempotence, source immutability and matching reasons');

// A first-day flow is a new event after a listing. The edition supplies the
// product catalogue, including shortened, brandless and descriptive headlines.
const firstDayEdition=JSON.parse(fs.readFileSync('tests/fixtures/syndication-2026-12-03.json','utf8')).articles;
const firstDayReports=firstDayEdition.filter(a=>/180억/.test(a.title)&&/첫날/.test(a.title));
assert.equal(firstDayReports.length,8);
const firstDayIds=new Set(firstDayReports.map(a=>a.id));
for(const input of [firstDayEdition,[...firstDayEdition].reverse(),[...firstDayEdition].sort(compareImportance)]){
 const grouped=groupStories(input);
 const selected=grouped.filter(s=>[s.a,...s.others].some(a=>firstDayIds.has(a.id)));
 assert.equal(selected.length,1,'all first-day 180억원 purchase reports occupy one card');
 assert.equal(selected[0].others.length,7);
 assert(selected[0].groupingReasons.includes('first-day-flow'));
 assert.equal(briefStories(grouped).filter(s=>[s.a,...s.others].some(a=>firstDayIds.has(a.id))).length,1);
 assert.deepEqual(new Set(grouped.flatMap(s=>[s.a,...s.others]).map(a=>a.url)),new Set(input.map(a=>a.url)));
 assert(!selected[0].others.some(a=>!/180억/.test(a.title)),'a launch campaign without the flow figure is a separate event');
}
const firstDayAnchor=firstDayReports.find(a=>/TIGER/.test(a.title)&&/개인/.test(a.title));
for(const [i,title] of [
 '미래에셋운용 TIGER 미국3개지수액티브 ETF 상장 첫날 개인 순매수 190억원',
 '미래에셋운용 TIGER 미국3개지수액티브 ETF 상장 첫날 기관 순매수 180억원',
 '미래에셋운용 TIGER 미국3개지수액티브 ETF 상장 첫날 개인 순매도 180억원',
 '미래에셋운용 TIGER 미국3개지수액티브 ETF 상장 첫날 개인 순유입 180억원',
 '미래에셋운용 TIGER 미국3개지수액티브 ETF 상장 첫날 개인 순매수 180억달러',
 '미래에셋운용 TIGER 미국3개지수액티브 ETF 하루 개인 순매수 180억원',
 '미래에셋운용 TIGER 미국3개지수액티브 ETF 올해 개인 순매수 180억원',
 '미래에셋운용 TIGER 미국3개지수액티브 ETF 신규 상장',
 '미래에셋운용 TIGER 미국3개지수액티브 ETF 상장 기념 현장 행사',
].entries()){
 const other={...firstDayAnchor,id:'first-day-negative-'+i,url:'https://example.com/first-day-negative/'+i,title};
 assert.equal(groupStories([firstDayAnchor,other]).length,2,title);
}
const unnamedFirstDay=firstDayReports.find(a=>/신규 ETF/.test(a.title));
const competingFirstDay={...firstDayAnchor,id:'first-day-other-product',url:'https://example.com/first-day-other-product',title:'미래에셋운용 TIGER 미국배당성장액티브 ETF 상장 첫날 개인 순매수 180억원'};
assert.equal(groupStories([firstDayAnchor,competingFirstDay,unnamedFirstDay]).length,3,'a generic new-ETF title cannot bridge two products reporting the same first-day amount');
const newProduct=[
 {...firstDayAnchor,id:'new-first-day-1',url:'https://example.com/new-first-day-1',title:'한투운용 ACE 미래전력인프라액티브 ETF 상장 첫날 개인 순매수 42억원'},
 {...firstDayAnchor,id:'new-first-day-2',url:'https://example.com/new-first-day-2',title:'한국투자신탁운용 미래전력인프라 ETF 첫 거래일 개인 42억 순매수'},
];
assert.equal(groupStories(newProduct).length,1,'product catalogue resolution also works for another manager and a previously unknown product');
assert.deepEqual(signature(groupStories([...firstDayEdition].reverse())),signature(groupStories(firstDayEdition)));
console.log('PASS: December 3 full edition: 8 first-day flow aliases use one card; exact amounts, investors, metrics, currencies, periods, launches, campaigns and competing-product ambiguity stay separate');

// Service announcements use operator/venue/audience/service evidence even when
// no individual fund is named. Replay the whole edition, not a title shortlist.
const serviceEdition=JSON.parse(fs.readFileSync('tests/fixtures/syndication-2026-12-03.json','utf8')).articles;
const serviceReports=serviceEdition.filter(a=>/미래에셋/.test(a.title)&&/영국|런던|英/.test(a.title)&&!/신한/.test(a.title));
assert.equal(serviceReports.length,49);
const serviceIds=new Set(serviceReports.map(a=>a.id));
const {marketScope:serviceMarketScope,storyMarketScope:serviceStoryScope,marketGroupMatches:serviceMarketMatches}=await import(topicMarketURL);
for(const input of [serviceEdition,[...serviceEdition].reverse(),[...serviceEdition].sort(compareImportance)]){
 const grouped=groupStories(input),matches=grouped.filter(s=>[s.a,...s.others].some(a=>serviceIds.has(a.id)));
 assert.equal(matches.length,1,'49 UK retail ETF market-making reports must use one card');
 assert.equal(matches[0].others.length,48);
 assert.equal(matches[0].a.summaryKind,'summary');
 assert(matches[0].groupingReasons.includes('service'));
 assert.equal(serviceStoryScope(matches[0]),'overseas');
 assert(serviceMarketMatches(matches[0],'overseas'));assert(!serviceMarketMatches(matches[0],'domestic'));
 assert(matches[0].others.every(a=>serviceMarketScope(a)==='overseas'));
 assert.deepEqual(new Set(grouped.flatMap(s=>[s.a,...s.others]).map(a=>a.url)),new Set(input.map(a=>a.url)));
 assert(grouped.some(s=>/신한은/.test(s.a.title)),'the multi-operator roundup remains available separately');
}
const serviceAnchor=serviceReports.find(a=>a.summaryKind==='summary');
for(const [i,title] of [
 '삼성증권 런던법인, 영국 개인투자자 ETF 시장에 유동성 공급 개시',
 '미래에셋증권 뉴욕법인, 미국 개인투자자 ETF 시장에 유동성 공급 개시',
 '미래에셋증권 런던법인, 영국 기관투자자 ETF 시장에 유동성 공급 개시',
 '미래에셋증권 런던법인, 영국 개인투자자 ETF 유동성 공급 중단',
 '미래에셋증권 런던법인, 영국 개인투자자 ETF 유동성 공급 재개',
 '미래에셋증권 런던법인, 영국 개인투자자 ETF 유동성 공급 추진',
 '미래에셋증권 런던법인 MAPS UK, 영국 개인 ETF 시장조성…Fidessa RSP 네트워크 합류',
 '미래에셋증권 런던법인 ROCK UK, 영국 개인 ETF 시장조성…Iress RSP 네트워크 합류',
].entries()){
 const other={...serviceAnchor,id:'service-negative-'+i,url:'https://example.com/service-negative/'+i,title,summary:undefined,summaryKind:undefined};
 assert.equal(groupStories([serviceAnchor,other]).length,2,title);
}
const unknownVenue={...serviceAnchor,id:'service-unknown-venue',url:'https://example.com/service-unknown-venue',title:'미래에셋증권 해외법인, 현지 리테일 ETF 시장 유동성 공급 개시',summary:undefined,summaryKind:undefined};
assert.equal(groupStories([serviceAnchor,unknownVenue]).length,1,'an omitted venue can inherit one unambiguous service event');
const anotherVenue={...unknownVenue,id:'service-us',url:'https://example.com/service-us',title:'미래에셋증권 미국 자회사, 미국 개인투자자 ETF 시장에 유동성 공급 개시'};
assert.equal(groupStories([serviceAnchor,anotherVenue,unknownVenue]).length,3,'a generic foreign operation cannot bridge UK and US services');
assert.deepEqual(signature(groupStories(serviceEdition)),signature(groupStories([...serviceEdition].reverse())));
console.log('PASS: 49 UK retail ETF service reports use one overseas card; source links, operator/venue/audience/network/entity/date/action distinctions and ambiguous venue guards retained');
const midnightService={...serviceAnchor,id:'service-midnight',url:'https://example.com/service-midnight',date:'2026-12-03',published:'2026-12-02T16:00:00Z',summary:undefined,summaryKind:undefined,title:'미래에셋증권 런던법인, 영국 리테일 ETF 유동성 공급 개시'};
assert.equal(groupStories([serviceAnchor,midnightService]).length,1,'elapsed time permits a midnight reprint of the same service announcement');
const explicitServiceDay=(day,id)=>({...serviceAnchor,id,url:'https://example.com/'+id,summary:undefined,summaryKind:undefined,title:'미래에셋증권 런던법인, 영국 리테일 ETF 시장 유동성 공급…12월 '+day+'일 개시'});
assert.equal(groupStories([explicitServiceDay(1,'service-day-1'),explicitServiceDay(2,'service-day-2')]).length,2,'conflicting explicit service dates remain separate');
const competitorBranch={...serviceAnchor,id:'service-second-branch',url:'https://example.com/service-second-branch',summary:undefined,summaryKind:undefined,title:'미래에셋증권 런던법인 ROCK UK, 영국 개인 ETF 시장조성…Iress RSP 네트워크 합류'};
assert.equal(groupStories([serviceAnchor,competitorBranch,unknownVenue]).length,3,'an unnamed subsidiary cannot bridge two explicitly different legal entities');
const serviceAssetManager={...serviceAnchor,id:'service-other-entity-type',url:'https://example.com/service-other-entity-type',summary:undefined,summaryKind:undefined,title:'미래에셋운용, 영국 리테일 ETF 시장 유동성 공급 개시'};
assert.equal(groupStories([serviceAnchor,serviceAssetManager]).length,2,'an asset manager cannot inherit a same-group securities company service announcement');


const december9=JSON.parse(fs.readFileSync('tests/fixtures/syndication-2026-12-09.json','utf8'));
const december9Articles=december9.articles.map(a=>({...a,category:announcementCategory(a.title)}));
const december9Original=JSON.stringify(december9Articles);
for(const input of [december9Articles,[...december9Articles].reverse(),[...december9Articles].sort(compareImportance)]){
 const groups=compressFlowTopics(groupStories(input));
 const members=s=>[s.a,...s.others];
 const education=groups.filter(s=>members(s).some(a=>/강남역8번출구|생각하는 도형|ETF 교육/.test(a.title)));
 const space=groups.filter(s=>members(s).some(a=>/KB(?:자산)?운용/.test(a.title)&&/우주|위성/.test(a.title)));
 assert.equal(education.length,1);assert.equal(members(education[0]).length,11);
 assert.equal(education[0].a.category,'마케팅','all educational channel aliases use marketing');
 assert.equal(space.length,1);assert.equal(members(space[0]).length,5);
 assert.deepEqual(new Set(groups.flatMap(members).map(a=>a.id)),new Set(input.map(a=>a.id)));
 assert.equal(groups.length,17,'other edition issues remain available');
}
assert.equal(JSON.stringify(december9Articles),december9Original,'source articles are unchanged');
console.log('PASS: December 9 actual edition: 11 Samsung and 5 KB reports become 2 cards in three orders; marketing classification, every source and 15 other issues retained');

// Real holiday-weekend edition: follow-up quotes cannot resurrect a superseded claim.
const policyFixture=JSON.parse(fs.readFileSync('tests/fixtures/policy-2026-12-28.json','utf8'));
const policyEdits=JSON.parse(fs.readFileSync('editorial/2026-12-28-policy-clarification.json','utf8')).items;
const policyArticles=policyFixture.articles.map(a=>{const edit=policyEdits.find(e=>e.id===a.id);return edit?{...a,summary:edit.text,summaryKind:edit.kind,summarySource:edit.sourceUrl}:a});
const policyIds=['76dfc53d70e775bfe559bb378a5138ae03b1c5cb86d194cf4d68df2f9bf5bd4b','4790d671580a0529fd9b44fe7ec83bc83c0f4cd3bca9be9d5aaf92a766853aaa','38111ebd21b3f846848677ab3a2b437f54ec2f636f40d6f0c0b22b68a86f9a4a'];
for(const rows of [policyArticles,[...policyArticles].reverse(),[...policyArticles].sort(compareImportance)]){
 const before=JSON.stringify(rows),groups=groupStories(rows);
 const policy=groups.filter(g=>[g.a,...g.others].some(a=>policyIds.includes(a.id)));
 assert.equal(policy.length,1);assert.equal(policy[0].a.id,policyIds[2]);assert.equal(policy[0].issue.role,'clarification');assert.match(policy[0].issue.title,/미확정/);
 assert.deepEqual(new Set([policy[0].a,...policy[0].others].map(a=>a.id)),new Set(policyIds));
 assert(!policy[0].issue.points.some(s=>s.startsWith('금감원, 소규모 ETF 상장폐지 기준 강화')));
 assert(groups.some(g=>g.issue?.key.endsWith('investment-advertising')));
 assert.equal(groups.flatMap(g=>[g.a,...g.others]).length,rows.length);assert.equal(JSON.stringify(rows),before);
 const regrouped=groupStories(groups.flatMap(g=>[g.a,...g.others]));
 assert.equal(regrouped.length,groups.length);
}
const policyBase=policyArticles.find(a=>a.id===policyIds[2]);
const later=(title,days=2)=>({...policyBase,id:'later',url:'https://example.com/later',title,summary:undefined,summaryKind:undefined,published:new Date(Date.parse(policyBase.published)+days*86400000).toISOString()});
const finalRule=later('금감원, 소규모 ETF 상장폐지 기준 최종 확정');
assert.equal(groupStories([policyBase,finalRule])[0].a.id,'later','a later finalized rule supersedes uncertainty');
assert.equal(groupStories([policyBase,later('금융위, 소규모 ETF 제도 개선 논의')]).length,2,'different agencies cannot silently bridge');
assert.equal(groupStories([policyBase,later('금감원, 소규모 ETF 제도 개선 논의',8)]).length,2,'bounded policy episode');
assert.equal(groupStories([policyBase,later('금감원, KODEX 반도체 ETF 상장폐지')]).length,2,'named product liquidation stays distinct');
assert.equal(groupStories([policyBase,later('금감원, 소규모 ETF 관련 제재 확정')]).length,2,'enforcement stays outside general policy');
const repeated={...later('금감원장, 소규모 ETF 정리 논의'),issueRepeat:true};
const historical={...policyBase,issueContextOnly:true};
assert.equal(groupStories([repeated,historical])[0].issue.repeat,true);
assert.equal(briefStories(groupStories([repeated,historical])).length,0,'repeat retained in all news, excluded from core brief');
assert.equal(groupStories([repeated,historical]).length,1);
assert.equal(groupStories([repeated,historical],false).length,2);
console.log('PASS: December 28 actual edition: one small-ETF issue, separate ad policy, clarification-first representative, final-rule update, bounded episode, agency/product/enforcement guards, original source retention and repeat suppression');
const withdrawn={...later('금감원, 소규모 ETF 상장폐지 확정 보도는 사실무근',3),id:'withdrawn',url:'https://example.com/withdrawn'};
assert.equal(groupStories([policyBase,finalRule,withdrawn])[0].a.id,withdrawn.id,'a later denial supersedes an earlier confirmed headline');

const cyber=policyArticles.filter(a=>/사이버보안/.test(a.title)&&/순자산/.test(a.title));
for(const rows of [cyber,[...cyber].reverse(),[...cyber].sort(compareImportance)]){
 const g=groupStories(rows);assert.equal(g.length,1,'cybersecurity AUM syndication, brandless aliases and next-day copies');assert.equal(g[0].others.length,rows.length-1);
}
for(const title of ['TIGER 글로벌AI사이버보안 ETF 순자산 3000억원 돌파','KODEX 글로벌AI사이버보안 ETF 순자산 2000억원 돌파','TIGER 글로벌AI사이버보안 ETF 개인 순매수 2000억원 돌파'])assert.equal(groupStories([cyber[0],{...cyber[0],id:'different',url:'https://example.com/different',title}]).length,2,title);
console.log('PASS: actual cybersecurity AUM reports form one card; amount, issuer and metric conflicts retained');
const cyberFull=groupStories(policyArticles).filter(g=>[g.a,...g.others].some(a=>cyber.some(c=>c.id===a.id)));assert.equal(cyberFull.length,1);assert.equal(cyberFull[0].others.length,cyber.length-1);
