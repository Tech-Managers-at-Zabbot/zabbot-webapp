"use client";
import React,{useEffect,useId,useRef,useState} from "react";
import {useQuery} from "@tanstack/react-query";
import {useUser} from "@/contexts/UserContext";
import {useSubscriptionEntitlement} from "@/lib/subscription-gating/useSubscriptionEntitlement";
import {isFreePreviewLesson} from "@/lib/subscription-gating/freePreview";
import {biteBreakdownQueryKey,alignedFoundationTones,type BiteBreakdownWord} from "@/lib/lessons/foundationVocabulary";
import {FoundationWordImage,FoundationWordPronunciation} from "./FoundationWordMedia";
import {getLearnerBiteBreakdown} from "@/services/generalApi/lessons/foundationLearner";

function BreakdownRow({word,onPlay}:{word:BiteBreakdownWord;onPlay:(audio:HTMLAudioElement)=>void}){
  const pronunciation=alignedFoundationTones(word);
  const differentForm=word.surfaceForm.normalize("NFC")!==word.yorubaText.normalize("NFC");
  return <li className="min-w-0 border-t border-[#E7C9A0] py-3 space-y-2 first:border-t-0">
    <div className="flex items-start gap-3 min-w-0">
      <FoundationWordImage word={word} compact/>
      <div className="flex-1 min-w-0 space-y-1">
        {(differentForm||!pronunciation)&&<p className="font-semibold text-lg text-[#B83C0D] [overflow-wrap:anywhere]">{word.surfaceForm}</p>}
        {differentForm&&<p className="text-xs text-[#713C14] [overflow-wrap:anywhere]">Base word: {word.yorubaText} — {word.englishGloss}</p>}
        {pronunciation?<div className="flex flex-wrap gap-x-2 justify-start max-w-full text-xs text-[#713C14]" aria-label={"Tones of "+word.yorubaText+": "+word.tones.join(" ")}>
          {pronunciation.words.map((letters,wi)=><span key={wi} className="inline-flex flex-wrap max-w-full" aria-hidden="true">{letters.map((letter,li)=><span key={li} className="inline-flex flex-col items-center"><span className={differentForm?"font-medium":"font-semibold text-lg text-[#B83C0D] leading-tight"}>{letter.text}</span><span>{letter.tone||"\u00a0"}</span></span>)}</span>)}
        </div>:!!word.tones.length&&<p className="text-xs text-[#713C14]">Tones: {word.tones.join(" ")}</p>}
        <p className="text-sm text-[#713C14] [overflow-wrap:anywhere]">{word.contextGloss||word.englishGloss}</p>
        {!differentForm&&word.contextGloss&&word.contextGloss!==word.englishGloss&&<p className="text-xs text-[#713C14] [overflow-wrap:anywhere]">Basic meaning: {word.englishGloss}</p>}
        {word.phoneticGuide&&<details className="text-xs text-[#713C14]"><summary className="cursor-pointer">Show phonetic pronunciation{differentForm?" of base word":""}</summary><p className="mt-1 italic [overflow-wrap:anywhere]">{word.phoneticGuide}</p></details>}
      </div>
    </div>
    <FoundationWordPronunciation word={word} breakdown onPlay={onPlay} baseWord={differentForm}/>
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
  // Same-scope successful data stays mounted during background revalidation.
  // A failed/denied request or changed scope still removes its media.
  const words=query.isSuccess?query.data:undefined;
  useEffect(()=>{if(words?.length===0)setOpen(false);},[words]);
  const pauseOthers=(active:HTMLAudioElement)=>{listRef.current?.querySelectorAll("audio").forEach(audio=>{if(audio!==active)audio.pause();});};
  if(!open&&!words?.length)return null;
  if(words?.length===0)return null;
  return <section className="w-full max-w-md mx-auto mt-3 rounded-xl border border-[#D2AA79] bg-white/40 text-[#5A2E10]">
    <button type="button" aria-expanded={open} aria-controls={panelId} className="min-h-11 w-full flex items-center justify-between gap-2 px-4 py-3 font-medium text-sm text-left" onClick={()=>{if(!open)void query.refetch();setOpen(value=>!value);}}>
      <span>Understand the Words</span><span aria-hidden="true">{open?"▾":"▸"}</span>
    </button>
    <div id={panelId} hidden={!open}>
      {open&&(!words&&(query.isFetching||query.isPending)?<p role="status" className="px-4 pb-3 text-sm">Checking word breakdown…</p>:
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

