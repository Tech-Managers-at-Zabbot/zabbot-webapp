"use client";
import React,{useEffect,useState} from "react";
import {foundation,foundationError,type Context,type LinkRow,type Scope,type Word} from "@/services/generalApi/lessons/foundation";

const control="rounded border border-gray-300 p-2 text-sm w-full bg-white text-gray-800";
const button="rounded border border-gray-300 px-2 py-1 text-sm disabled:opacity-50";
export default function FoundationLinksEditor({scope,id}:{scope:Scope;id:string}) {
  const [open,setOpen]=useState(false), [context,setContext]=useState<Context|null>(null);
  const [links,setLinks]=useState<LinkRow[]>([]), [enabled,setEnabled]=useState(false);
  const [query,setQuery]=useState(""), [words,setWords]=useState<Word[]>([]), [page,setPage]=useState(1),[total,setTotal]=useState(0);
  const [busy,setBusy]=useState(false),[error,setError]=useState(""),[notice,setNotice]=useState("");
  const reload=async()=>{setBusy(true);setError("");setNotice("");try{const result=await foundation.context(scope,id);setContext(result);setEnabled(result.parent.enabled);setLinks(result.links);}catch(e){setError(foundationError(e));}finally{setBusy(false);}};
  useEffect(()=>{if(open){void reload();} /* eslint-disable-next-line react-hooks/exhaustive-deps */},[open,id,scope]);
  useEffect(()=>{if(!open||!context)return;const abort=new AbortController();foundation.words(query,context.parent.languageId,page,abort.signal).then(r=>{setWords(r.items);setTotal(r.total);}).catch(e=>{if(!abort.signal.aborted)setError(foundationError(e));});return()=>abort.abort();},[open,context,query,page]);
  const change=(i:number,patch:Partial<LinkRow>)=>setLinks(a=>a.map((v,j)=>i===j?{...v,...patch}:v));
  const move=(i:number,d:number)=>setLinks(a=>{const b=[...a];[b[i],b[i+d]]=[b[i+d],b[i]];return b;});
  const save=async()=>{if(!context)return;if(scope==="bite"&&links.some(l=>!l.surfaceForm?.trim())){setError("Word as used in this Bite is required for every linked word.");return;}setBusy(true);setError("");setNotice("");try{const result=await foundation.save(scope,id,enabled,links,context.revision);setContext(result);setLinks(result.links);setEnabled(result.parent.enabled);setNotice("Saved foundation settings.");}catch(e){setError(foundationError(e));}finally{setBusy(false);}};
  const title=scope==="step"?"Foundation Vocabulary":"Understand the words";
  return <details className="my-3 rounded border border-gray-300 bg-white p-3 text-gray-800" open={open} onToggle={e=>setOpen(e.currentTarget.open)}>
    <summary className="cursor-pointer font-medium text-sm">{title} (ADMIN){context ? (context.parent.enabled?" — Enabled":" — Disabled"):""}</summary>
    {open&&<div className="space-y-3 pt-3">
      {error&&<p role="alert" className="text-sm text-red-700">{error}</p>}
      {notice&&<p role="status" className="text-sm text-green-700">{notice}</p>}
      {!context?<button type="button" className={button} disabled={busy} onClick={()=>void reload()}>{busy?"Loading…":"Retry"}</button>:<>
      <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={enabled} disabled={busy} onChange={e=>setEnabled(e.target.checked)}/> Enable {title}</label>
      <p className="text-xs text-gray-600">Disabling retains assignments. Only approved words and approved assignments will be eligible for the future learner display. Save here separately from the content editor.</p>
      <fieldset disabled={busy} className="space-y-2">
        {links.map((link,i)=><div key={i} className="rounded border p-2 space-y-2">
          <div className="flex flex-wrap justify-between gap-2"><span className="text-sm font-medium">{link.yorubaText} — {link.englishGloss} ({link.status})</span><div className="flex gap-1"><button type="button" aria-label="Move up" className={button} disabled={i===0} onClick={()=>move(i,-1)}>↑</button><button type="button" aria-label="Move down" className={button} disabled={i===links.length-1} onClick={()=>move(i,1)}>↓</button><button type="button" className={button} onClick={()=>setLinks(a=>a.filter((_,j)=>i!==j))}>Unlink</button></div></div>
          {scope==="bite"&&<><label className="block text-xs">Word as used in this Bite<span className="text-red-700" aria-hidden="true"> *</span><input required className={control} value={link.surfaceForm||""} onChange={e=>change(i,{surfaceForm:e.target.value})}/></label><label className="block text-xs">Contextual meaning (optional)<input className={control} value={link.contextGloss||""} onChange={e=>change(i,{contextGloss:e.target.value})}/></label></>}
          <label className="flex items-center gap-2 text-xs"><input type="checkbox" checked={link.approved} disabled={link.status!=="approved"&&!link.approved} onChange={e=>change(i,{approved:e.target.checked})}/> Approved for this {scope}</label>
        </div>)}
        <label className="block text-xs">Search reusable words<input className={control} value={query} onChange={e=>{setQuery(e.target.value);setPage(1);}} placeholder="English or Yorùbá"/></label>
        <div className="max-h-40 overflow-auto space-y-1">{words.filter(w=>w.status!=="archived"&&(scope==="bite"||!links.some(l=>l.wordId===w.id))).map(w=><button key={w.id} type="button" className={button+" block w-full text-left"} onClick={()=>setLinks(a=>[...a,{wordId:w.id,yorubaText:w.yorubaText,englishGloss:w.englishGloss,status:w.status,approved:false,...(scope==="bite"?{surfaceForm:w.yorubaText,contextGloss:""}:{})}])}>+ {w.yorubaText} — {w.englishGloss} ({w.status})</button>)}</div>
        <div className="flex items-center gap-2 text-xs"><button type="button" className={button} disabled={page<=1} onClick={()=>setPage(p=>p-1)}>Previous</button><span>Page {page} of {Math.max(1,Math.ceil(total/25))}</span><button type="button" className={button} disabled={page*25>=total} onClick={()=>setPage(p=>p+1)}>Next</button></div>
      </fieldset>
      <div className="flex gap-2"><button type="button" disabled={busy} className="rounded bg-[#012657] text-white px-3 py-2 text-sm disabled:opacity-50" onClick={()=>void save()}>Save {title}</button><button type="button" disabled={busy} className={button} onClick={()=>void reload()}>Reload saved settings</button></div>
      </>}
    </div>}
  </details>;
}
