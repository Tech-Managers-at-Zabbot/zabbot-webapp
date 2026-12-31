"use client";
/* eslint-disable @next/next/no-img-element */

import React,{useEffect,useId,useRef,useState} from "react";
import {useQuery} from "@tanstack/react-query";
import {useUser} from "@/contexts/UserContext";
import {useSubscriptionEntitlement} from "@/lib/subscription-gating/useSubscriptionEntitlement";
import {isFreePreviewLesson} from "@/lib/subscription-gating/freePreview";
import {alignedFoundationTones,foundationQueryKey,type FoundationWord,type FoundationMedia} from "@/lib/lessons/foundationVocabulary";
import {getLearnerFoundationVocabulary} from "@/services/generalApi/lessons/foundationLearner";

const button="min-h-11 px-4 py-2 rounded-lg border border-[#AD783F] text-[#713C14] bg-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 disabled:opacity-50";
const primary="min-h-11 px-4 py-2 rounded-lg bg-[#B83C0D] text-white font-medium focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2";
const voiceLabel=(voice:FoundationMedia["voice"])=>voice==="female"?"Female voice":voice==="male"?"Male voice":"Recording";

function WordCard({word}:{word:FoundationWord}) {
  const recordings=word.media.filter(m=>m.kind==="audio");
  const image=word.media.find(m=>m.kind==="image");
  const [selected,setSelected]=useState(recordings[0]?.id??"");
  const [audioError,setAudioError]=useState(false);
  const [imageError,setImageError]=useState(false);
  const audioRef=useRef<HTMLAudioElement|null>(null);
  const recording=recordings.find(m=>m.id===selected)??recordings[0];
  const pronunciation=alignedFoundationTones(word);
  // Capture the element, not the ref at cleanup: it may already be nulled
  // by React or reassigned to the next pronunciation.
  useEffect(()=>{const element=audioRef.current;return()=>{element?.pause();};},[recording?.id,recording?.url]);
  const choose=(id:string)=>{audioRef.current?.pause();setAudioError(false);setSelected(id);};
  return <div className="rounded-2xl border border-[#D2AA79] bg-[#FFFDF0] p-3 sm:p-5 space-y-3 text-center min-w-0">
    {image&&!imageError&&<img src={image.url} alt={word.englishGloss} loading="lazy" decoding="async" referrerPolicy="no-referrer" onError={()=>setImageError(true)} className="rounded-xl w-full max-h-56 sm:max-h-64 object-contain mx-auto" />}
    <p className="text-[#975945] text-sm font-medium [overflow-wrap:anywhere]">{word.englishGloss}</p>
    {pronunciation?<div aria-label={word.yorubaText} className="flex flex-wrap justify-center gap-x-3 gap-y-2 max-w-full">
      {pronunciation.words.map((letters,wi)=><span key={wi} className="inline-flex flex-wrap justify-center max-w-full" aria-hidden="true">
        {letters.map((letter,li)=><span key={li} className="inline-flex flex-col items-center">
          <span className="text-[#D34B18] font-bold leading-tight text-[clamp(1.75rem,6vw,3rem)]">{letter.text}</span>
          <span className="min-h-5 text-[#975945] text-sm font-medium">{letter.tone||"\u00a0"}</span>
        </span>)}
      </span>)}
      <span className="sr-only">{word.yorubaText}. Tones: {word.tones.join(" ")}</span>
    </div>:<>
      <p className="text-[#D34B18] font-bold text-[clamp(1.75rem,6vw,3rem)] [overflow-wrap:anywhere]">{word.yorubaText}</p>
      {!!word.tones.length&&<p className="text-[#975945] text-sm">Tones: {word.tones.join(" ")}</p>}
    </>}
    {word.phoneticGuide&&<details className="rounded-lg border border-[#D2AA79] p-2 text-[#713C14] text-sm text-left">
      <summary className="cursor-pointer py-2">Show phonetic pronunciation</summary>
      <p className="text-center font-semibold italic [overflow-wrap:anywhere]">{word.phoneticGuide}</p>
    </details>}
    {recordings.length>1&&<div className="flex flex-wrap gap-2 justify-center" role="group" aria-label="Choose pronunciation recording">
      {recordings.map((m,i)=><button type="button" key={m.id} className={button+(recording?.id===m.id?" bg-orange-100 border-[#B83C0D] font-semibold":"")} aria-pressed={recording?.id===m.id} onClick={()=>choose(m.id)}>{voiceLabel(m.voice)}{recordings.filter(r=>r.voice===m.voice).length>1?" "+(recordings.slice(0,i+1).filter(r=>r.voice===m.voice).length):""}</button>)}
    </div>}
    {recording&&<div className="mx-auto max-w-md min-w-0">
      <p className="text-sm text-[#713C14] mb-1">Listen · {voiceLabel(recording.voice)}</p>
      <audio key={recording.id+"|"+recording.url} ref={audioRef} src={recording.url} controls preload="none" onError={()=>setAudioError(true)} aria-label={"Pronunciation of "+word.yorubaText+", "+voiceLabel(recording.voice)} className="w-full max-w-full"/>
      {audioError&&<p role="status" className="text-sm text-red-700">Recording could not be played. Try another voice if available.</p>}
    </div>}
  </div>;
}

function Practice({lessonId,userId,entitlementKey}:{lessonId:string;userId:string;entitlementKey:string}) {
  const [open,setOpen]=useState(false);
  const [position,setPosition]=useState(0);
  const headingId=useId();
  const tileButton=useRef<HTMLButtonElement|null>(null);
  const cardHeading=useRef<HTMLHeadingElement|null>(null);
  const focusCard=useRef(false),focusTile=useRef(false);
  const query=useQuery({
    queryKey:foundationQueryKey(userId,lessonId,entitlementKey),
    queryFn:({signal})=>getLearnerFoundationVocabulary(lessonId,signal),
    staleTime:0,gcTime:0,retry:false,
    refetchOnMount:"always",refetchOnWindowFocus:"always",refetchOnReconnect:"always",
    refetchInterval:open?30000:false,refetchIntervalInBackground:false,
  });
  // Never render old data on a failed request or while revalidating access.
  const words=query.isSuccess&&!query.isFetching?query.data:undefined;
  const index=words?Math.min(position,Math.max(0,words.length-1)):0;
  const current=words?.[index];
  useEffect(()=>{
    if(words?.length===0){setOpen(false);setPosition(0);}
  },[words]);
  const exit=()=>{focusTile.current=true;setOpen(false);setPosition(0);};
  const start=()=>{focusCard.current=true;setPosition(0);setOpen(true);void query.refetch();};
  const navigate=(next:number)=>{focusCard.current=true;setPosition(next);};
  useEffect(()=>{if(open&&current&&focusCard.current){cardHeading.current?.focus();focusCard.current=false;}else if(!open&&words?.length&&focusTile.current){tileButton.current?.focus();focusTile.current=false;}},[open,current,words]);
  // Initial absent, disabled, or unauthorized data does not change the Step
  // introduction. Once opened, loading/failure is confined to optional practice.
  if(!open&&!words?.length)return null;
  if(words?.length===0)return null;
  return <section aria-labelledby={headingId} className="mt-6 rounded-2xl bg-white/80 border border-[#D2AA79] p-4 sm:p-5 w-full min-w-0 text-[#620000]">
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div className="min-w-0">
        <h3 id={headingId} className="font-semibold text-lg">Foundation Vocabulary</h3>
        <p className="text-sm text-[#713C14]">Learn the individual words before the conversation. Optional practice.</p>
      </div>
      {!open?<button ref={tileButton} type="button" onClick={start} className={primary}>Explore {words?.length} {words?.length===1?"word":"words"}</button>:<button type="button" onClick={exit} className={button}>Back to Step</button>}
    </div>
    {open&&<div className="mt-4 space-y-3">
      {query.isFetching||query.isPending?<p role="status" className="text-sm">Checking Foundation Vocabulary…</p>:
        query.isError?<div role="status" className="space-y-2"><p className="text-sm">Foundation Vocabulary is unavailable right now. You can still continue the Step.</p><button className={button} type="button" onClick={()=>void query.refetch()}>Retry</button></div>:
        current&&<>
          <h4 ref={cardHeading} tabIndex={-1} className="text-sm font-medium text-[#713C14] outline-none" aria-live="polite">Word {index+1} of {words?.length}</h4>
          <WordCard key={current.id+":"+current.media.map(m=>m.id+":"+m.url).join("|")} word={current}/>
          <div className="flex flex-wrap justify-between gap-2">
            <button type="button" className={button} disabled={index===0} onClick={()=>navigate(index-1)}>Previous</button>
            {index+1<(words?.length??0)?<button type="button" className={primary} onClick={()=>navigate(index+1)}>Next word</button>:<button type="button" className={primary} onClick={exit}>Finish practice</button>}
          </div>
          <button type="button" onClick={exit} className="min-h-11 underline text-sm text-[#713C14]">Skip practice</button>
        </>}
    </div>}
  </section>;
}

export default function FoundationVocabulary({lessonId}:{lessonId:string}) {
  const {userDetails}=useUser();
  const {state,entitlement}=useSubscriptionEntitlement();
  const userId=typeof userDetails?.id==="string"?userDetails.id:"";
  // UI checks only suppress requests, never confer access. An active admin or
  // exact free Step is authorized independently by the server middleware.
  const mayRequest=!!userId&&!!lessonId&&(userDetails?.role==="admin"||isFreePreviewLesson(lessonId)||state==="granted");
  if(!mayRequest)return null;
  const entitlementKey=[state,entitlement?.reason??"",entitlement?.accessUntil??"",userDetails?.role??""].join(":");
  // New scope unmounts old audio and state; gcTime=0 discards inactive queries.
  return <Practice key={JSON.stringify([userId,lessonId,entitlementKey])} userId={userId} lessonId={lessonId} entitlementKey={entitlementKey}/>;
}
