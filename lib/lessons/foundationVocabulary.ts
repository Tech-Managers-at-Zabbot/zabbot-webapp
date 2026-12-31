import { getBitePronunciation, type BitePronunciation, type YorubaTone } from "./yorubaPronunciation";

export type FoundationMedia = { id:string; kind:"image"|"audio"; voice:"none"|"male"|"female"|"unspecified"; url:string };
export type FoundationWord = { id:string; yorubaText:string; englishGloss:string; phoneticGuide:string; tones:YorubaTone[]; displayOrder:number; media:FoundationMedia[] };
const object=(value:unknown):value is Record<string,unknown>=>!!value&&typeof value==="object"&&!Array.isArray(value);
function mediaValid(value:unknown):value is FoundationMedia {
  if(!object(value)||typeof value.id!=="string"||typeof value.url!=="string")return false;
  if(value.kind!=="audio"&&value.kind!=="image")return false;
  if(value.kind==="audio"&&!["male","female","unspecified"].includes(String(value.voice)))return false;
  if(value.kind==="image"&&value.voice!=="none")return false;
  try {
    const url=new URL(value.url);
    const prefix=value.kind==="audio"?"/dgotesgcy/video/upload/":"/dgotesgcy/image/upload/";
    return url.protocol==="https:"&&url.hostname==="res.cloudinary.com"&&!url.port&&!url.username&&!url.password&&!url.search&&!url.hash&&url.pathname.startsWith(prefix)&&url.pathname.length>prefix.length;
  }catch{return false;}
}
function wordValid(value:unknown):value is FoundationWord {
  return object(value)&&typeof value.id==="string"&&typeof value.yorubaText==="string"&&!!value.yorubaText.trim()&&typeof value.englishGloss==="string"&&!!value.englishGloss.trim()&&typeof value.phoneticGuide==="string"&&Array.isArray(value.tones)&&value.tones.every(t=>t==="Do"||t==="Re"||t==="Mi")&&typeof value.displayOrder==="number"&&Number.isSafeInteger(value.displayOrder)&&value.displayOrder>0&&Array.isArray(value.media)&&value.media.every(mediaValid)&&value.media.some(m=>m.kind==="audio");
}
export function parseFoundationResponse(value:unknown, lessonId:string):FoundationWord[] {
  if(!object(value)||value.lessonId!==lessonId||!Array.isArray(value.words)||value.words.length>100||!value.words.every(wordValid))throw new Error("Invalid foundation vocabulary response");
  const words=value.words as FoundationWord[];
  if(new Set(words.map(w=>w.id)).size!==words.length||new Set(words.map(w=>w.displayOrder)).size!==words.length)throw new Error("Invalid foundation order");
  return [...words].sort((a,b)=>a.displayOrder-b.displayOrder);
}
export function alignedFoundationTones(word:FoundationWord):BitePronunciation|null {
  const pronunciation=getBitePronunciation(word.yorubaText,word.tones.join(" "));
  if(!pronunciation)return null;
  // Never infer a placement that contradicts the independently approved labels.
  const fromSpelling=pronunciation.words.flat().flatMap(letter=>letter.tone?[letter.tone]:[]);
  return fromSpelling.join(" ")===word.tones.join(" ")?pronunciation:null;
}
export const foundationQueryKey=(userId:string,lessonId:string,entitlementKey:string)=>["learner-foundation",userId,lessonId,entitlementKey] as const;


export type BiteBreakdownWord=FoundationWord & {surfaceForm:string;contextGloss:string};
export function parseBiteBreakdownResponse(value:unknown,lessonId:string,contentId:string):BiteBreakdownWord[]{
  if(!object(value)||value.lessonId!==lessonId||value.contentId!==contentId||!Array.isArray(value.words)||value.words.length>100||
    !value.words.every(w=>object(w)&&typeof w.surfaceForm==="string"&&!!w.surfaceForm.trim()&&typeof w.contextGloss==="string"&&wordValid(w)))throw Error("Invalid word breakdown response");
  const words=value.words as BiteBreakdownWord[];
  // Repeated master words are intentional at different sentence positions.
  if(new Set(words.map(w=>w.displayOrder)).size!==words.length)throw Error("Invalid word breakdown order");
  return [...words].sort((a,b)=>a.displayOrder-b.displayOrder);
}
export const biteBreakdownQueryKey=(userId:string,lessonId:string,contentId:string,entitlementKey:string)=>["learner-bite-breakdown",userId,lessonId,contentId,entitlementKey] as const;

// Scope coordination strictly to playback involving a breakdown recording.
// Muted animated vocabulary clips may continue while sound plays.
export function coordinateBiteBreakdownPlayback(active:HTMLMediaElement,players:Iterable<HTMLMediaElement>):void{
  if(active.muted)return;
  const isBreakdown=(player:HTMLMediaElement)=>player.hasAttribute("data-word-breakdown-audio");
  for(const player of players){
    if(player!==active&&!player.paused&&!player.muted&&(isBreakdown(active)||isBreakdown(player)))player.pause();
  }
}
