import config from './policy-issues.json';
import type {Article} from './news';
export type PolicyRole='discussion'|'clarification'|'confirmed';
export type PolicyIssue={key:string;title:string;points:string[];label:string;role:PolicyRole;repeat:boolean;asOf:string;sourceIds:string[]};
const test=(pattern:string,text:string)=>new RegExp(pattern,'i').test(text);
const text=(a:Article)=>a.title+' '+(a.summaryKind==='summary'?a.summary||'':'');
const clean=(s:string)=>s.normalize('NFKC').replace(/\s+/g,'').toLowerCase();
export function policyTopic(a:Article){
 const t=text(a);if(test(config.excluded,a.title))return;
 // A named fund's liquidation is a distinct product event, not a market-wide policy.
 if(/(?:ACE|TIGER|KODEX|RISE|SOL|PLUS|HANARO|KIWOOM)\s*[가-힣A-Z0-9]{2,}/i.test(a.title))return;
 const topics=config.topics.filter(rule=>rule.all.every(p=>test(p,t)));
 return topics.length===1?topics[0]:undefined;
}
export function policyRole(a:Article):PolicyRole{
 const t=clean(text(a));
 if(test(config.clarification,t))return 'clarification';
 if(test(config.confirmed,t)&&!test(config.tentative,t))return 'confirmed';
 return 'discussion';
}
export function policyIssueKeys(articles:Article[]){
 const rows=articles.flatMap(a=>{const topic=policyTopic(a);if(!topic)return [];
  const agencies=config.agencies.filter(rule=>test(rule.pattern,text(a))).map(x=>x.id);
  // Joint regulator/association notices retain the lead regulator as identity.
  const agency=agencies.includes('fss')?'fss':agencies.includes('fsc')?'fsc':agencies[0]||'';
  return [{a,topic,agency}];
 });
 const out=new Map<string,string>();
 for(const r of rows){
  const nearby=rows.filter(p=>p.topic.id===r.topic.id&&Math.abs(Date.parse(p.a.published)-Date.parse(r.a.published))<=config.maxHours*3600000);
  const agencies=[...new Set(nearby.map(p=>p.agency).filter(Boolean))];
  const agency=r.agency||(agencies.length===1?agencies[0]:'');
  if(agency)out.set(r.a.id,'policy:'+agency+':'+r.topic.id);
 }
 return out;
}
export function policyIssueDecision(a:Article,b:Article,keys:Map<string,string>):boolean|undefined{
 const x=keys.get(a.id),y=keys.get(b.id);if(!x&&!y)return;
 if(!x||!y)return false;
 return x===y&&Math.abs(Date.parse(a.published)-Date.parse(b.published))<=config.maxHours*3600000;
}
// A later reprint of a quote never outranks a correction. A genuinely later
// confirmed rule supersedes the earlier uncertainty. Selection is order independent.
export function comparePolicyRepresentatives(a:Article,b:Article){
 const rank=(x:Article)=>({discussion:0,clarification:1,confirmed:2}[policyRole(x)]);
 const mixed=(x:Article)=>/강화.*미확정|강화.*확정.{0,12}없/.test(clean(x.title))?1:0;
 return rank(b)-rank(a)||(b.summaryKind==='summary'?1:0)-(a.summaryKind==='summary'?1:0)
  ||mixed(a)-mixed(b)||b.published.localeCompare(a.published)||a.id.localeCompare(b.id);
}
export function selectPolicyRepresentative(members:Article[]){
 const states=members.filter(a=>policyRole(a)!=='discussion').sort((a,b)=>b.published.localeCompare(a.published)||a.id.localeCompare(b.id));
 const role=states.length?policyRole(states[0]):'discussion';
 const boundary=states.find(a=>policyRole(a)!==role)?.published;
 return members.filter(a=>policyRole(a)===role&&(!boundary||a.published>=boundary)).sort(comparePolicyRepresentatives)[0];
}
export function presentPolicyIssue(members:Article[],keys:Map<string,string>):PolicyIssue|undefined{
 if(!members.every(a=>keys.has(a.id)))return;
 const selected=selectPolicyRepresentative(members);
 const topic=policyTopic(selected);if(!topic)return;
 const role=policyRole(selected),verified=selected.summaryKind==='summary';
 // Do not turn a misleading headline's first clause into a confirmed fact.
 const unconfirmed=role==='clarification'&&/미확정|확정.{0,12}(?:없|아니)/.test(clean(text(selected)));
 const title=unconfirmed?topic.unconfirmedTitle:selected.title;
 const points=verified?[selected.summary!]:[title];
 return {key:keys.get(selected.id)!,title,points,label:verified?'이슈 요약':'이슈 정리 · 제목 기준',role,
  repeat:members.filter(a=>!a.issueContextOnly).every(a=>a.issueRepeat===true),
  asOf:selected.published,sourceIds:members.map(a=>a.id).sort()};
}
