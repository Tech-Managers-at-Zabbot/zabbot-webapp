"use client";
import React,{useEffect,useId,useRef,useState} from "react";
import {useQuery} from "@tanstack/react-query";
import {useUser} from "@/contexts/UserContext";
import {useSubscriptionEntitlement} from "@/lib/subscription-gating/useSubscriptionEntitlement";
import {isFreePreviewLesson} from "@/lib/subscription-gating/freePreview";
import {biteBreakdownQueryKey,alignedFoundationTones,type BiteBreakdownWord,type FoundationMedia} from "@/lib/lessons/foundationVocabulary";
import {getLearnerBiteBreakdown} from "@/services/generalApi/lessons/foundationLearner";

const voiceLabel=(voice:FoundationMedia["voice"])=>voice==="female"?"Female voice":voice==="male"?"Male voice":"Recording";

function BreakdownRow({word,onPlay}:{word:BiteBreakdownWord;onPlay:(audio:HTMLAudioElement)=>void}){
  const recordings=word.media.filter(m=>m.kind==="audio");
  const [selected,setSelected]=useState(recordings[0]?.id??"");
  const [audioError,setAudioError]=useState(false);
  const audioRef=useRef<HTMLAudioElement|null>(null);
  const recording=recordings.find(m=>m.id===selected)??recordings[0];
  const pronunciation=alignedFoundationTones(word);
  const differentForm=word.surfaceForm.normalize("NFC")!==word.yorubaText.normalize("NFC");
  useEffect(()=>{const audio=audioRef.current;return()=>{audio?.pause();};},[recording?.id,recording?.url]);
  return <li className="min-w-0 border-t border-[#E7C9A0] py-3 space-y-2 first:border-t-0">
    <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
      <span className="font-semibold text-lg text-[#B83C0D] [overflow-wrap:anywhere]">{word.surfaceForm}</span>
      <span className="text-sm text-[#713C14] [overflow-wrap:anywhere]">{word.contextGloss||word.englishGloss}</span>
    </div>
    {differentForm&&<p className="text-xs text-[#713C14]">Base word: {word.yorubaText} — {word.englishGloss}</p>}
    {!differentForm&&word.contextGloss&&word.contextGloss!==word.englishGloss&&<p className="text-xs text-[#713C14]">Basic meaning: {word.englishGloss}</p>}
    {pronunciation&&<div className="flex flex-wrap gap-x-2 justify-start text-xs text-[#713C14]" aria-label={"Tones of "+word.yorubaText+": "+word.tones.join(" ")}>
      {pronunciation.words.map((letters,wi)=><span key={wi} className="inline-flex flex-wrap" aria-hidden="true">{letters.map((letter,li)=><span key={li} className="inline-flex flex-col items-center"><span className="font-medium">{letter.text}</span><span>{letter.tone||"\u00a0"}</span></span>)}</span>)}
    </div>}
    {word.phoneticGuide&&<details className="text-xs text-[#713C14]"><summary className="cursor-pointer">Show phonetic pronunciation{differentForm?" of base word":""}</summary><p className="mt-1 italic [overflow-wrap:anywhere]">{word.phoneticGuide}</p></details>}
    {recordings.length>1&&<label className="block text-xs text-[#713C14]">Pronunciation voice<select className="block mt-1 min-h-11 w-full rounded-lg border border-[#D2AA79] bg-white px-2 text-sm" value={recording?.id??""} onChange={e=>{audioRef.current?.pause();setAudioError(false);setSelected(e.target.value);}}>{recordings.map((m,i)=><option key={m.id} value={m.id}>{voiceLabel(m.voice)}{recordings.filter(r=>r.voice===m.voice).length>1?" "+(recordings.slice(0,i+1).filter(r=>r.voice===m.voice).length):""}</option>)}</select></label>}
    {recording&&<div className="min-w-0"><p className="text-xs text-[#713C14] mb-1">{differentForm?"Listen to the base word":"Listen"} · {voiceLabel(recording.voice)}</p>
      <audio key={recording.id+"|"+recording.url} ref={audioRef} src={recording.url} controls preload="none" data-word-breakdown-audio="true" onPlay={e=>onPlay(e.currentTarget)} onError={()=>setAudioError(true)} aria-label={"Pronunciation of "+word.yorubaText+", "+voiceLabel(recording.voice)} className="w-full max-w-full"/>
      {audioError&&<p role="status" className="text-xs text-red-700">Recording could not be played. Try another voice if available.</p>}
    </div>}
  </li>;
}

function Breakdown({lessonId,contentId,userId,entitlementKey}:{lessonId:string;contentId:string;userId:string;entitlementKey:string}){
  const [open,setOpen]=useState(false),panelId=useId();
  const listRef=useRef<HTMLUListElement|null>(null);
  const query=useQuery({
    queryKey:biteBreakdownQueryKey(userId,lessonId,contentId,entitlementKey),
    queryFn:({signal})=>getLearnerBiteBreakdown(lessonId,contentId,signal),
    staleTime:0,gcTime:0,retry:false,
    refetchOnMount:"always",refetchOnWindowFocus:"always",refetchOnReconnect:"always",
    refetchInterval:open?30000:false,refetchIntervalInBackground:false,
  });
  const words=query.isSuccess&&!query.isFetching?query.data:undefined;
  useEffect(()=>{if(words?.length===0)setOpen(false);},[words]);
  const pauseOthers=(active:HTMLAudioElement)=>{listRef.current?.querySelectorAll("audio").forEach(audio=>{if(audio!==active)audio.pause();});};
  if(!open&&!words?.length)return null;
  if(words?.length===0)return null;
  return <section className="w-full max-w-md mx-auto mt-3 rounded-xl border border-[#D2AA79] bg-white/40 text-[#5A2E10]">
    <button type="button" aria-expanded={open} aria-controls={panelId} className="min-h-11 w-full flex items-center justify-between gap-2 px-4 py-3 font-medium text-sm text-left" onClick={()=>{if(!open)void query.refetch();setOpen(!open);}}>
      <span>Understand the Words</span><span aria-hidden="true">{open?"▾":"▸"}</span>
    </button>
    <div id={panelId} hidden={!open}>
      {open&&(query.isFetching||query.isPending?<p role="status" className="px-4 pb-3 text-sm">Checking word breakdown…</p>:
        query.isError?<div role="status" className="px-4 pb-3 text-sm"><p>Word breakdown is unavailable. You can still continue this Bite.</p><button type="button" className="underline min-h-11" onClick={()=>void query.refetch()}>Retry</button></div>:
        <ul ref={listRef} className="px-4 pb-3 text-left">{words?.map(word=><BreakdownRow key={word.displayOrder+":"+word.id+":"+word.media.map(m=>m.id+":"+m.url).join("|")} word={word} onPlay={pauseOthers}/>)}</ul>)}
    </div>
  </section>;
}

export default function UnderstandWords({lessonId,contentId}:{lessonId:string;contentId:string}){
  const {userDetails}=useUser();
  const {state,entitlement}=useSubscriptionEntitlement();
  const userId=typeof userDetails?.id==="string"?userDetails.id:"";
  // Server entitlement is always authoritative. No cached rows across scopes.
  if(!userId||!lessonId||!contentId||!(userDetails?.role==="admin"||isFreePreviewLesson(lessonId)||state==="granted"))return null;
  const entitlementKey=[state,entitlement?.reason??"",entitlement?.accessUntil??"",userDetails?.role??""].join(":");
  return <Breakdown key={JSON.stringify([userId,lessonId,contentId,entitlementKey])} userId={userId} lessonId={lessonId} contentId={contentId} entitlementKey={entitlementKey}/>;
}
