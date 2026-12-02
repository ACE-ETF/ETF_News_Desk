import {groupStories,type Story} from './brief';
export type DisplayStory=Story;
// Compatibility export for callers. All compression now uses the same event
// resolver; a shared theme cannot override product, date, direction or amount.
export function compressStoryCoverage(stories:Story[]):Story[]{
 return groupStories(stories.flatMap(s=>[s.a,...s.others]));
}
export const compressFlowTopics=compressStoryCoverage;
