import axiosInstance from "../../axiosInstance";
export type WordStatus = "draft" | "approved" | "archived";
export type MediaStatus = "draft" | "approved" | "rejected";
export type WordInput = { languageId:string; stableKey:string; yorubaText:string; englishGloss:string; senseKey:string; phoneticGuide:string; tones:string[] };
export type Word = WordInput & { id:string; status:WordStatus; version:number; stepCount?:number; reviewEvidence?:string };
export type MediaInput = { kind:"image"|"audio"; voice:string; url:string; sha256:string; sourceType:string; sourceId:string; attribution:string };
export type MediaCandidate = {sourceType:string;sourceId:string;url:string;label:string};
export type Media = MediaInput & { id:string; status:MediaStatus; version:number; reviewEvidence:string };
export type Detail = { word:Word; media:Media[]; uses:{id:string; title:string; journey:string; approved:boolean}[]; breakdownCount:number };
export type LinkRow = { wordId:string; approved:boolean; yorubaText:string; englishGloss:string; status:WordStatus; surfaceForm?:string; contextGloss?:string };
export type Scope = "step"|"bite";
export type Context = { parent:{id:string; title:string; languageId:string; enabled:boolean}; links:LinkRow[]; revision:string };
const base="/lessons/admin/foundation";
export const foundation = {
  languages: async()=> (await axiosInstance.get<{data:{id:string;title:string}[]}>(base+"/languages")).data.data,
  words: async(q:string,languageId:string,page=1,signal?:AbortSignal,includeArchived=false)=> (await axiosInstance.get<{data:{items:Word[];total:number;page:number}}>(base+"/words",{params:{q,languageId:languageId||undefined,page,includeArchived:includeArchived?"true":undefined},signal})).data.data,
  mediaSources: async(languageId:string,kind:MediaInput["kind"],voice:string,q:string)=> (await axiosInstance.get<{data:MediaCandidate[]}>(base+"/media-sources",{params:{languageId,kind,voice,q}})).data.data,
  detail: async(id:string)=> (await axiosInstance.get<{data:Detail}>(base+"/words/"+id)).data.data,
  create: async(input:WordInput)=> (await axiosInstance.post<{data:Detail}>(base+"/words",input)).data.data,
  edit: async(id:string,input:WordInput,version:number)=> (await axiosInstance.put<{data:Detail}>(base+"/words/"+id,{...input,version})).data.data,
  wordStatus: async(id:string,status:WordStatus,version:number,reviewEvidence:string)=> (await axiosInstance.put<{data:Detail}>(base+"/words/"+id+"/status",{status,version,reviewEvidence})).data.data,
  addMedia: async(id:string,input:MediaInput)=> (await axiosInstance.post<{data:Detail}>(base+"/words/"+id+"/media",input)).data.data,
  mediaStatus: async(id:string,mediaId:string,status:MediaStatus,version:number,reviewEvidence:string)=> (await axiosInstance.put<{data:Detail}>(base+"/words/"+id+"/media/"+mediaId+"/status",{status,version,reviewEvidence})).data.data,
  context: async(scope:Scope,id:string)=> (await axiosInstance.get<{data:Context}>(base+"/"+scope+"s/"+id)).data.data,
  save: async(scope:Scope,id:string,enabled:boolean,links:LinkRow[],revision:string)=> (await axiosInstance.put<{data:Context}>(base+"/"+scope+"s/"+id,{enabled,links,revision})).data.data,
};
export function foundationError(e:unknown):string {
  const error=e as {response?:{data?:{message?:string}};message?:string};
  return error?.response?.data?.message || error?.message || "Unable to complete request.";
}


