"use client";
import React,{useEffect,useState} from "react";
import {foundation,foundationError,type Detail,type Word,type WordInput,type MediaInput,type WordStatus,type MediaStatus} from "@/services/generalApi/lessons/foundation";
const field="w-full rounded border border-gray-300 bg-white p-2 text-sm";
const btn="rounded border border-gray-300 px-3 py-2 text-sm disabled:opacity-50";
const primary=btn+" bg-[#012657] text-white";
const blank=(languageId=""):WordInput=>({languageId,stableKey:"",yorubaText:"",englishGloss:"",senseKey:"general",phoneticGuide:"",tones:[]});
const blankMedia:MediaInput={kind:"audio",voice:"female",url:"",sha256:"",sourceType:"manual",sourceId:"",attribution:""};
export default function FoundationVocabulary(){
  const [languages,setLanguages]=useState<{id:string;title:string}[]>([]),[language,setLanguage]=useState("");
  const [q,setQ]=useState(""),[page,setPage]=useState(1),[items,setItems]=useState<Word[]>([]),[total,setTotal]=useState(0),[refresh,setRefresh]=useState(0);
  const [detail,setDetail]=useState<Detail|null>(null),[input,setInput]=useState<WordInput|null>(null),[toneText,setToneText]=useState("");
  const [media,setMedia]=useState<MediaInput>(blankMedia),[evidence,setEvidence]=useState(""),[busy,setBusy]=useState(false),[error,setError]=useState(""),[notice,setNotice]=useState("");
  useEffect(()=>{foundation.languages().then(setLanguages).catch(e=>setError(foundationError(e)));},[]);
  useEffect(()=>{const abort=new AbortController();foundation.words(q,language,page,abort.signal).then(r=>{setItems(r.items);setTotal(r.total);}).catch(e=>{if(!abort.signal.aborted)setError(foundationError(e));});return()=>abort.abort();},[q,language,page,refresh]);
  const show=(d:Detail)=>{setDetail(d);setInput(d.word);setToneText(d.word.tones.join(" "));setEvidence("");};
  const perform=async(fn:()=>Promise<Detail>,message:string)=>{setBusy(true);setError("");setNotice("");try{show(await fn());setRefresh(n=>n+1);setNotice(message);}catch(e){setError(foundationError(e));}finally{setBusy(false);}};
  const update=(key:keyof WordInput,value:string)=>setInput(i=>i?{...i,[key]:value}:i);
  const status=(s:WordStatus)=>{if(detail)void perform(()=>foundation.wordStatus(detail.word.id,s,detail.word.version,evidence),"Word status saved.");};
  const mediaStatus=(id:string,version:number,s:MediaStatus)=>{if(detail)void perform(()=>foundation.mediaStatus(detail.word.id,id,s,version,evidence),"Media review saved.");};
  return <section className="relative z-20 bg-white rounded-lg shadow-sm p-4 sm:p-6 text-[#012657] space-y-4">
    <div className="flex flex-wrap items-center justify-between gap-2"><h2 className="text-xl font-semibold">Foundation Vocabulary</h2><button type="button" className={primary} disabled={busy} onClick={()=>{setDetail(null);setInput(blank(language||languages[0]?.id));setToneText("");setMedia(blankMedia);setEvidence("");setError("");setNotice("");}}>+ Add word</button></div>
    <p className="text-sm">Reusable basic words are managed separately from conversational Bites. No learner content is published here.</p>
    {error&&<p role="alert" className="text-red-700 text-sm">{error}</p>}{notice&&<p role="status" className="text-green-700 text-sm">{notice}</p>}
    <div className="grid sm:grid-cols-2 gap-2"><label className="text-sm">Search<input className={field} value={q} onChange={e=>{setQ(e.target.value);setPage(1);}} placeholder="English or Yorùbá"/></label><label className="text-sm">Language<select className={field} value={language} onChange={e=>{setLanguage(e.target.value);setPage(1);}}><option value="">All languages</option>{languages.map(l=><option key={l.id} value={l.id}>{l.title}</option>)}</select></label></div>
    <div className="overflow-x-auto"><table className="w-full text-sm text-left"><thead><tr><th className="p-2">Yorùbá</th><th>English</th><th>Sense</th><th>Status</th><th>Steps</th><th></th></tr></thead><tbody>{items.map(w=><tr key={w.id} className="border-t"><td className="p-2">{w.yorubaText}</td><td>{w.englishGloss}</td><td>{w.senseKey}</td><td>{w.status}</td><td>{w.stepCount}</td><td><button type="button" className={btn} disabled={busy} onClick={()=>{setMedia(blankMedia);void perform(()=>foundation.detail(w.id),"");}}>Manage</button></td></tr>)}</tbody></table></div>
    {!items.length&&<p className="text-sm">No foundation words found.</p>}
    <div className="flex gap-2 items-center text-sm"><button type="button" className={btn} disabled={page===1} onClick={()=>setPage(p=>p-1)}>Previous</button><span>{total} words · page {page}</span><button type="button" className={btn} disabled={page*25>=total} onClick={()=>setPage(p=>p+1)}>Next</button></div>
    {input&&<div className="border rounded p-4 space-y-4"><h3 className="font-semibold">{detail?"Manage word — "+detail.word.status:"New draft word"}</h3>
      <fieldset disabled={busy||detail?.word.status==="archived"} className="grid sm:grid-cols-2 gap-3">
        <label className="text-sm">Language<select disabled={!!detail} className={field} value={input.languageId} onChange={e=>update("languageId",e.target.value)}><option value="">Select language</option>{languages.map(l=><option key={l.id} value={l.id}>{l.title}</option>)}</select></label>
        {([["stableKey","Stable key"],["yorubaText","Yorùbá"],["englishGloss","English meaning"],["senseKey","Meaning / sense key"],["phoneticGuide","Optional phonetic guide"]] as const).map(([k,label])=><label key={k} className="text-sm">{label}<input disabled={k==="stableKey"&&!!detail} className={field} value={input[k]} onChange={e=>update(k,e.target.value)}/></label>)}
        <label className="text-sm">Tones (Do Re Mi)<input className={field} value={toneText} onChange={e=>setToneText(e.target.value)}/></label>
        <button type="button" className={primary} onClick={()=>{const payload={...input,tones:toneText.trim().split(/\s+/).filter(Boolean)};void perform(()=>detail?foundation.edit(detail.word.id,payload,detail.word.version):foundation.create(payload),"Saved draft; approval is separate.");}}>Save draft</button>
      </fieldset>
      {detail&&<>
        <label className="block text-sm">Review evidence (required for approval or media rejection)<textarea className={field} value={evidence} onChange={e=>setEvidence(e.target.value)}/></label>
        <div className="flex flex-wrap gap-2">{(["approved","draft","archived"] as const).map(s=><button type="button" key={s} disabled={busy||s===detail.word.status||(s==="approved"&&!evidence.trim())} className={btn} onClick={()=>status(s)}>{s==="approved"?"Approve word":s==="draft"?"Return to draft":"Archive word"}</button>)}</div>
        <p className="text-sm">Step assignments: {detail.uses.length} · Bite breakdowns: {detail.breakdownCount}</p>{detail.uses.map(u=><p className="text-xs" key={u.id}>{u.journey} / {u.title} ({u.approved?"approved":"draft"})</p>)}
        <h4 className="font-semibold">Media</h4>
        {detail.media.map(m=><div key={m.id} className="border rounded p-3 space-y-2 text-sm"><p>{m.kind} · {m.voice} · {m.status} · {m.sourceType}</p><a href={m.url} target="_blank" rel="noreferrer" className="underline break-all">Preview media</a>{m.kind==="audio"&&<audio controls preload="none" src={m.url} className="w-full"/>}<p className="break-all text-xs">SHA-256: {m.sha256}</p><p className="text-xs">{m.reviewEvidence}</p><div className="flex gap-2 flex-wrap">{(["approved","draft","rejected"] as const).map(s=><button type="button" key={s} className={btn} disabled={busy||s===m.status||detail.word.status==="archived"||(s!=="draft"&&!evidence.trim())} onClick={()=>mediaStatus(m.id,m.version,s)}>{s==="approved"?"Approve media":s==="draft"?"Return to draft":"Reject"}</button>)}</div></div>)}
        <fieldset disabled={busy||detail.word.status==="archived"} className="grid sm:grid-cols-2 gap-2">
          <legend className="font-medium text-sm">Attach existing verified Cloudinary asset as draft</legend>
          <label className="text-sm">Media type<select className={field} value={media.kind} onChange={e=>setMedia(m=>({...m,kind:e.target.value as MediaInput["kind"],voice:e.target.value==="image"?"none":"female"}))}><option value="audio">Audio</option><option value="image">Image</option></select></label>
          <label className="text-sm">Voice<select className={field} value={media.voice} onChange={e=>setMedia(m=>({...m,voice:e.target.value}))}>{(media.kind==="image"?["none"]:["female","male","unspecified"]).map(v=><option key={v}>{v}</option>)}</select></label>
          <label className="text-sm">Source<select className={field} value={media.sourceType} onChange={e=>setMedia(m=>({...m,sourceType:e.target.value,sourceId:""}))}>{["manual","flashcard","para","bite"].map(v=><option key={v}>{v}</option>)}</select></label>
          {media.sourceType!=="manual"&&<label className="text-sm">Existing source record ID<input className={field} value={media.sourceId} onChange={e=>setMedia(m=>({...m,sourceId:e.target.value}))}/></label>}
          {([["url","Cloudinary URL"],["sha256","Verified SHA-256"],["attribution","Attribution / provenance"]] as const).map(([k,label])=><label key={k} className="text-sm">{label}<input className={field} value={media[k]} onChange={e=>setMedia(m=>({...m,[k]:e.target.value}))}/></label>)}
          <button type="button" className={primary} onClick={()=>void perform(async()=>{const d=await foundation.addMedia(detail.word.id,media);setMedia(blankMedia);return d;},"Attached as draft.")}>Attach draft media</button>
        </fieldset>
      </>}
      <button type="button" className={btn} disabled={busy} onClick={()=>{setInput(null);setDetail(null);}}>Close editor</button>
    </div>}
  </section>;
}
