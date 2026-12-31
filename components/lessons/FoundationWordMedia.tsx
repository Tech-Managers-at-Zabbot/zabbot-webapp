"use client";
/* eslint-disable @next/next/no-img-element */
import {useEffect,useRef,useState} from "react";
import {Pause,Volume2,X} from "lucide-react";
import type {FoundationMedia,FoundationWord} from "@/lib/lessons/foundationVocabulary";

const voiceLabel=(voice:FoundationMedia["voice"])=>voice==="female"?"Female voice":voice==="male"?"Male voice":"Recording";
const focus="focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#B83C0D]";

function ImagePreview({image,gloss,compact}:{image:FoundationMedia;gloss:string;compact:boolean}){
  const [failed,setFailed]=useState(false);
  const [expandedFailed,setExpandedFailed]=useState(false);
  const [expanded,setExpanded]=useState(false);
  const dialog=useRef<HTMLDialogElement|null>(null);
  const trigger=useRef<HTMLButtonElement|null>(null);
  const open=()=>{
    setExpandedFailed(false);
    if(dialog.current&&!dialog.current.open){dialog.current.showModal();setExpanded(true);}
  };
  if(failed)return null;
  return <>
    <button ref={trigger} type="button" aria-label={"Enlarge image: "+gloss} onClick={open}
      className={(compact?"h-20 w-20 shrink-0 overflow-hidden rounded-lg bg-white/70 border border-[#E7C9A0]":"block w-full rounded-xl")+" "+focus}>
      <img src={image.url} alt={gloss} loading="lazy" decoding="async" referrerPolicy="no-referrer"
        onError={()=>{dialog.current?.close();setFailed(true);}}
        className={compact?"h-full w-full object-contain":"rounded-xl w-full max-h-56 sm:max-h-64 object-contain mx-auto"}/>
    </button>
    <dialog ref={dialog} aria-label={"Image: "+gloss} onClose={()=>{setExpanded(false);trigger.current?.focus();}}
      className="m-auto w-[min(92vw,48rem)] max-h-[90dvh] rounded-2xl bg-[#FFFDF0] p-3 text-[#713C14] shadow-xl backdrop:bg-black/60">
      <div className="flex justify-end mb-2">
        <button type="button" aria-label="Close image" className={"inline-flex h-11 w-11 items-center justify-center rounded-full border border-[#D2AA79] bg-white "+focus} onClick={()=>dialog.current?.close()}><X size={22} aria-hidden="true"/></button>
      </div>
      {expanded&&(expandedFailed?<p role="status" className="p-4 text-sm">Image could not be loaded.</p>:
        <img src={image.url} alt={gloss} loading="lazy" decoding="async" referrerPolicy="no-referrer" onError={()=>setExpandedFailed(true)}
          className="w-full max-h-[72dvh] rounded-xl object-contain"/>)}
    </dialog>
  </>;
}
export function FoundationWordImage({word,compact=false}:{word:FoundationWord;compact?:boolean}){
  const image=word.media.find(m=>m.kind==="image");
  return image?<ImagePreview key={image.id+"|"+image.url} image={image} gloss={word.englishGloss} compact={compact}/>:null;
}

// Each player has its own mount, state, and cancellation token.
// Native play/pause events remain authoritative when other Bite audio pauses it.
function PronunciationPlayer({recording,label,breakdown,onPlay,randomRecordings}:{recording:FoundationMedia;label:string;breakdown:boolean;onPlay?:(audio:HTMLAudioElement)=>void;randomRecordings?:FoundationMedia[]}){
  const audioRef=useRef<HTMLAudioElement|null>(null);
  const attempt=useRef(0);
  const [playing,setPlaying]=useState(false);
  const [pending,setPending]=useState(false);
  const [error,setError]=useState(false);
  useEffect(()=>{
    const audio=audioRef.current;
    const token=attempt;
    return()=>{token.current++;audio?.pause();};
  },[]);
  const stop=()=>{attempt.current++;setPlaying(false);setPending(false);};
  const toggle=async()=>{
    const audio=audioRef.current;
    if(!audio)return;
    if(playing||pending||!audio.paused){audio.pause();stop();return;}
    setError(false);
    // Choose on the user gesture, not on a render/refetch. Keep the same
    // audio element so playback coordination and browser gesture rules hold.
    if(randomRecordings?.length){
      const chosen=randomRecordings[Math.floor(Math.random()*randomRecordings.length)];
      if(audio.src!==chosen.url)audio.src=chosen.url;
      else if(audio.error)audio.load();
      if(audio.currentTime>0)audio.currentTime=0;
    }else if(audio.error)audio.load();
    const request=++attempt.current;
    setPending(true);
    try{
      await audio.play();
      if(attempt.current===request&&audioRef.current===audio){setPending(false);setPlaying(!audio.paused);}
    }catch{
      if(attempt.current===request&&audioRef.current===audio){stop();setError(true);}
    }
  };
  const active=playing||pending;
  return <>
    <button type="button" aria-label={(active?"Pause ":"Play ")+label} title={(active?"Pause ":"Play ")+label}
      onClick={()=>void toggle()} className={"inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#804520] text-white "+focus}>
      {active?<Pause size={19} aria-hidden="true"/>:<Volume2 size={19} aria-hidden="true"/>}
    </button>
    <audio ref={audioRef} src={recording.url} preload="none" hidden data-word-breakdown-audio={breakdown?"true":undefined}
      aria-label={label} onPlay={e=>{setPlaying(true);setPending(false);setError(false);onPlay?.(e.currentTarget);}}
      onPause={e=>{if(e.currentTarget.paused)stop();}} onEnded={stop} onError={()=>{stop();setError(true);}}/>
    {error&&<p role="status" className="basis-full text-xs text-red-700">{breakdown?"Recording could not be played. Try again.":"Recording could not be played. Try again or choose another voice."}</p>}
  </>;
}

export function FoundationWordPronunciation({word,breakdown=false,onPlay,baseWord=false}:{word:FoundationWord;breakdown?:boolean;onPlay?:(audio:HTMLAudioElement)=>void;baseWord?:boolean}){
  const recordings=word.media.filter(m=>m.kind==="audio");
  const [selected,setSelected]=useState(recordings[0]?.id??"");
  const recording=recordings.find(m=>m.id===selected)??recordings[0];
  if(!recording)return null;
  const wordLabel=(baseWord?"base word ":"")+"pronunciation of "+word.yorubaText;
  if(breakdown)return <div className="flex flex-wrap items-center gap-2 min-w-0">
    <PronunciationPlayer key={JSON.stringify(recordings.map(m=>[m.id,m.url]))} recording={recordings[0]} randomRecordings={recordings} label={wordLabel} breakdown onPlay={onPlay}/>
    {baseWord&&<span className="text-xs text-[#713C14]">Base word pronunciation</span>}
  </div>;
  const label=(baseWord?"base word ":"")+"pronunciation of "+word.yorubaText+", "+voiceLabel(recording.voice);
  return <div className={"flex flex-wrap items-center gap-2 min-w-0 "+(breakdown?"":"justify-center")}>
    <PronunciationPlayer key={recording.id+"|"+recording.url} recording={recording} label={label} breakdown={breakdown} onPlay={onPlay}/>
    {recordings.length>1?<select aria-label={"Pronunciation voice for "+word.yorubaText} value={recording.id}
      className={"min-h-11 min-w-0 max-w-full rounded-lg border border-[#D2AA79] bg-white px-2 text-sm text-[#713C14] "+focus}
      onChange={e=>setSelected(e.target.value)}>
      {recordings.map((m,i)=><option key={m.id} value={m.id}>{voiceLabel(m.voice)}{recordings.filter(r=>r.voice===m.voice).length>1?" "+(recordings.slice(0,i+1).filter(r=>r.voice===m.voice).length):""}</option>)}
    </select>:<span className="text-xs text-[#713C14]">{voiceLabel(recording.voice)}</span>}
    {baseWord&&<span className="text-xs text-[#713C14]">Base word pronunciation</span>}
  </div>;
}
