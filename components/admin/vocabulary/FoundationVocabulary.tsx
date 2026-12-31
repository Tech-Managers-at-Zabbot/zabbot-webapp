"use client";
import React,{useEffect,useRef,useState} from "react";
import {mediaAccept,normalizeFoundationTones,uploadFoundationFile,verifyFoundationDelivery,validateFoundationFile} from "@/lib/lessons/foundationAdminMedia";
import {foundation,foundationError,type Detail,type Word,type WordInput,type MediaCandidate,type WordStatus,type MediaStatus} from "@/services/generalApi/lessons/foundation";
const field="w-full rounded border border-gray-300 bg-white p-2 text-sm";
const btn="rounded border border-gray-300 px-3 py-2 text-sm disabled:opacity-50";
const primary=btn+" bg-[#012657] text-white";
const Required=()=> <span className="text-red-700" aria-hidden="true"> *</span>;
const blank=(languageId=""):WordInput=>({languageId,stableKey:"",yorubaText:"",englishGloss:"",senseKey:"general",phoneticGuide:"",tones:[]});
const slots=[{key:"image",kind:"image",voice:"none",label:"Image"},{key:"female",kind:"audio",voice:"female",label:"Female pronunciation"},{key:"male",kind:"audio",voice:"male",label:"Male pronunciation"}] as const;
type Slot=typeof slots[number];
type Selection={file?:File;url?:string;sourceType:string;sourceId:string;label:string;attribution:string};
type Pending=Partial<Record<Slot["key"],Selection>>;
const sameInput=(a:WordInput,b:WordInput)=>a.languageId===b.languageId&&a.stableKey===b.stableKey&&a.yorubaText.trim().normalize("NFC")===b.yorubaText&&a.englishGloss.trim().normalize("NFC")===b.englishGloss&&a.senseKey.trim().normalize("NFC")===b.senseKey&&JSON.stringify(a.tones)===JSON.stringify(b.tones);
const isYoruba=(s:string)=>s.normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().trim()==="yoruba";

function MediaSlot({slot,languageId,selection,disabled,onSelect}:{slot:Slot;languageId:string;selection?:Selection;disabled:boolean;onSelect:(s?:Selection)=>void}){
  const [query,setQuery]=useState(""),[results,setResults]=useState<MediaCandidate[]>([]),[searching,setSearching]=useState(false),[message,setMessage]=useState(""),[url,setUrl]=useState("");
  const [fileKey,setFileKey]=useState(0);
  const request=useRef(0);
  useEffect(()=>{request.current++;setResults([]);setSearching(false);setMessage("");},[languageId]);
  const search=async()=>{
    const n=++request.current;setSearching(true);setResults([]);setMessage("");
    try{const found=await foundation.mediaSources(languageId,slot.kind,slot.voice,query.trim());if(n===request.current){setResults(found);if(!found.length)setMessage("No matching reusable media found.");}}
    catch(e){if(n===request.current)setMessage(foundationError(e));}
    finally{if(n===request.current)setSearching(false);}
  };
  return <div className="rounded border border-gray-200 p-3 space-y-2 text-sm">
    <h5 className="font-semibold">{slot.label}</h5>
    <label className="block">Choose file<input key={fileKey} type="file" aria-label={slot.label+" file"} accept={mediaAccept(slot.kind)} className={field} disabled={disabled} onChange={e=>{const file=e.target.files?.[0];if(!file)return;try{validateFoundationFile(file,slot.kind);setMessage("");onSelect({file,sourceType:"manual",sourceId:"",label:file.name,attribution:""});}catch(err){setMessage(foundationError(err));setFileKey(k=>k+1);}}}/></label>
    {selection&&<div className="rounded bg-gray-50 p-2"><p className="break-words">{selection.label} — {selection.url?"Ready to verify and attach":"Selected for upload"}</p><button type="button" className={btn} disabled={disabled} onClick={()=>{onSelect(undefined);setFileKey(k=>k+1);}}>Remove selection</button></div>}
    <details><summary className="cursor-pointer underline">Reuse existing media</summary>
      <div className="mt-2 space-y-2">
        <label>Search Bites, Flashcards or Pàrà<input className={field} value={query} disabled={disabled} onChange={e=>setQuery(e.target.value)} placeholder="English or Yorùbá word"/></label>
        <button type="button" className={btn} disabled={disabled||searching||!languageId||query.trim().length<2} onClick={()=>void search()}>{searching?"Searching…":"Search media"}</button>
        {results.map((r,i)=><div className="border-t pt-2" key={r.sourceId+r.url+i}><p>{r.label||"Existing media"} · {r.sourceType==="para"?"Pàrà":r.sourceType==="bite"?"Bite":"Flashcard"}</p>{slot.kind==="audio"?<audio controls preload="none" src={r.url} className="w-full"/>:<a href={r.url} target="_blank" rel="noreferrer" className="underline">Preview image</a>}<button type="button" className={btn} disabled={disabled} onClick={()=>{setFileKey(k=>k+1);onSelect({...r,attribution:""});}}>{slot.kind==="audio"?"Use this recording":"Use this image"}</button></div>)}
        <label className="block">Or use an existing Cloudinary link<input className={field} value={url} disabled={disabled} onChange={e=>setUrl(e.target.value)} placeholder="Paste link"/></label>
        <button type="button" className={btn} disabled={disabled||!url.trim()} onClick={()=>{try{const u=new URL(url.trim());if(u.protocol!=="https:"||u.hostname!=="res.cloudinary.com")throw Error("Use a Zabbot Cloudinary link.");onSelect({url:url.trim(),sourceType:"manual",sourceId:"",label:"Existing Cloudinary media",attribution:""});setFileKey(k=>k+1);setMessage("");}catch(e){setMessage(foundationError(e));}}}>Use link</button>
      </div>
    </details>
    {selection&&<label className="block">Credit / attribution (optional)<input className={field} disabled={disabled} value={selection.attribution} onChange={e=>onSelect({...selection,attribution:e.target.value})}/></label>}
    {message&&<p role="status">{message}</p>}
  </div>;
}

export default function FoundationVocabulary(){
  const [languages,setLanguages]=useState<{id:string;title:string}[]>([]),[language,setLanguage]=useState("");
  const [q,setQ]=useState(""),[page,setPage]=useState(1),[items,setItems]=useState<Word[]>([]),[total,setTotal]=useState(0),[refresh,setRefresh]=useState(0);
  const [includeArchived,setIncludeArchived]=useState(false);
  const [detail,setDetail]=useState<Detail|null>(null),[input,setInput]=useState<WordInput|null>(null),[toneText,setToneText]=useState("");
  const [pending,setPending]=useState<Pending>({}),[editorKey,setEditorKey]=useState(0),[reviews,setReviews]=useState<Record<string,boolean>>({}),[wordReviewed,setWordReviewed]=useState(false);
  const [busy,setBusy]=useState(false),[error,setError]=useState(""),[notice,setNotice]=useState(""),[progress,setProgress]=useState("");
  const saving=useRef(false);
  useEffect(()=>{foundation.languages().then(setLanguages).catch(e=>setError(foundationError(e)));},[]);
  useEffect(()=>{const abort=new AbortController();foundation.words(q,language,page,abort.signal,includeArchived).then(r=>{if(abort.signal.aborted)return;setItems(r.items);setTotal(r.total);if(page>1&&(page-1)*25>=r.total)setPage(Math.max(1,Math.ceil(r.total/25)));}).catch(e=>{if(!abort.signal.aborted)setError(foundationError(e));});return()=>abort.abort();},[q,language,page,refresh,includeArchived]);
  const show=(d:Detail)=>{setDetail(d);setInput(d.word);setToneText(d.word.tones.join(" "));setReviews({});setWordReviewed(false);};
  const reset=()=>{setPending({});setEditorKey(k=>k+1);setReviews({});setWordReviewed(false);setError("");setNotice("");};
  const update=(key:keyof WordInput,value:string)=>{setInput(i=>i?{...i,[key]:value}:i);setWordReviewed(false);};
  const select=(key:Slot["key"],s?:Selection)=>{setPending(p=>({...p,[key]:s}));setWordReviewed(false);};
  const dirty=(()=>{if(!input||!detail)return !!input;try{return !sameInput({...input,tones:normalizeFoundationTones(toneText)},detail.word);}catch{return true;}})();
  const hasPending=slots.some(s=>!!pending[s.key]);
  const perform=async(fn:()=>Promise<Detail>,message:string)=>{
    if(saving.current)return;saving.current=true;setBusy(true);setError("");setNotice("");
    try{const d=await fn();if(d.word.status==="archived"&&!includeArchived){setDetail(null);setInput(null);setToneText("");setItems(old=>old.filter(w=>w.id!==d.word.id));}else show(d);setRefresh(n=>n+1);setNotice(message);}catch(e){setError(foundationError(e));}finally{saving.current=false;setBusy(false);}
  };
  const saveWord=async()=>{
    if(!input||saving.current)return;
    saving.current=true;setBusy(true);setError("");setNotice("");let saved=detail;let activeSlot="";
    try{
      if(!input.languageId)throw Error("Language is required.");
      if(!input.yorubaText.trim())throw Error("Yorùbá spelling is required.");
      if(!input.englishGloss.trim())throw Error("English meaning is required.");
      const payload={...input,senseKey:input.senseKey.trim()||"general",tones:normalizeFoundationTones(toneText)};
      setProgress("Saving word…");
      if(!saved){saved=await foundation.create(payload);show(saved);}
      else if(dirty||(!saved.word.phoneticGuide&&isYoruba(languages.find(l=>l.id===input.languageId)?.title||""))){saved=await foundation.edit(saved.word.id,payload,saved.word.version);show(saved);}
      else {saved=await foundation.detail(saved.word.id);show(saved);}
      setRefresh(n=>n+1);
      for(const slot of slots){
        let selected=pending[slot.key];if(!selected)continue;activeSlot=slot.label;
        if(!selected.url){
          if(!selected.file)throw Error("Choose a file.");
          setProgress("Uploading "+slot.label+"…");
          const url=await uploadFoundationFile(selected.file,slot.kind);
          selected={...selected,url,file:undefined};select(slot.key,selected);
        }
        const url=selected.url!;
        // If an attach response was lost, reuse the already attached row.
        if(!saved.media.some(m=>m.kind===slot.kind&&m.voice===slot.voice&&m.url===url)){
          setProgress("Verifying and saving "+slot.label+"…");
          const sha256=await verifyFoundationDelivery(url,slot.kind);
          saved=await foundation.addMedia(saved.word.id,{kind:slot.kind,voice:slot.voice,url,sha256,sourceType:selected.sourceType,sourceId:selected.sourceId,attribution:selected.attribution});
          show(saved);
        }
        select(slot.key,undefined);
      }
      setEditorKey(k=>k+1);
      setNotice("Word saved. Any new media are saved as drafts. Review and approve separately.");
    }catch(e){setError((activeSlot?"Word saved; "+activeSlot+" was not confirmed as attached. Select Save Word to retry. ":saved?"Existing word retained. ":"")+foundationError(e));}
    finally{setProgress("");setBusy(false);saving.current=false;}
  };
  const status=(s:WordStatus)=>{if(!detail)return;if(s==="archived"&&!window.confirm("Archive this word? Existing records are retained."))return;void perform(()=>foundation.wordStatus(detail.word.id,s,detail.word.version,s==="approved"?"ADMIN confirmed spelling, English meaning, tonal indicators and at least one approved pronunciation recording.":""),s==="archived"?"Word archived. It is hidden from the default catalogue.":"Word status saved.");};
  const mediaStatus=(id:string,version:number,s:MediaStatus)=>{if(!detail)return;if(s==="rejected"&&!window.confirm("Confirm that you reviewed this media and found it unsuitable. Reject it? The record is retained."))return;void perform(()=>foundation.mediaStatus(detail.word.id,id,s,version,s==="approved"?"ADMIN confirmed the media was previewed and matches the word, including the selected voice where applicable.":s==="rejected"?"ADMIN reviewed and rejected the media as unsuitable.":""),"Media review saved.");};
  const canLeave=()=>!(dirty||hasPending)||window.confirm("Discard unsaved edits or selected files?");
  return <section className="relative z-20 bg-white rounded-lg shadow-sm p-4 sm:p-6 text-[#012657] space-y-4">
    <div className="flex flex-wrap items-center justify-between gap-2"><h2 className="text-xl font-semibold">Foundation Vocabulary</h2><button type="button" className={primary} disabled={busy||!languages.length} onClick={()=>{if(!canLeave())return;reset();setDetail(null);setInput(blank(language||languages.find(l=>isYoruba(l.title))?.id||""));setToneText("");}}>+ Add word</button></div>
    <p className="text-sm">Manage reusable words and pronunciation recordings.</p>
    {error&&<p role="alert" className="text-red-700 text-sm">{error}</p>}{notice&&<p role="status" className="text-green-700 text-sm">{notice}</p>}
    <div className="grid sm:grid-cols-2 gap-2"><label className="text-sm">Search<input className={field} value={q} onChange={e=>{setQ(e.target.value);setPage(1);}} placeholder="English or Yorùbá"/></label><label className="text-sm">Language<select className={field} value={language} onChange={e=>{setLanguage(e.target.value);setPage(1);}}><option value="">All languages</option>{languages.map(l=><option key={l.id} value={l.id}>{l.title}</option>)}</select></label></div>
    <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={includeArchived} disabled={busy} onChange={e=>{const checked=e.target.checked;setIncludeArchived(checked);setPage(1);if(!checked){setItems(old=>old.filter(w=>w.status!=="archived"));if(detail?.word.status==="archived"){setDetail(null);setInput(null);setToneText("");}}}}/>Show archived words</label>
    <div className="overflow-x-auto"><table className="w-full text-sm text-left"><thead><tr><th className="p-2">Yorùbá</th><th>English</th><th>Language</th><th>Status</th><th>Steps</th><th></th></tr></thead><tbody>{items.map(w=><tr key={w.id} className="border-t"><td className="p-2">{w.yorubaText}</td><td>{w.englishGloss}{w.senseKey!=="general"?" ("+w.senseKey+")":""}</td><td>{languages.find(l=>l.id===w.languageId)?.title||"—"}</td><td>{w.status}</td><td>{w.stepCount}</td><td><button type="button" className={btn} disabled={busy} onClick={()=>{if(!canLeave())return;reset();void perform(()=>foundation.detail(w.id),"");}}>Manage</button></td></tr>)}</tbody></table></div>
    {!items.length&&<p className="text-sm">No foundation words found.</p>}
    <div className="flex gap-2 items-center text-sm"><button type="button" className={btn} disabled={page===1} onClick={()=>setPage(p=>p-1)}>Previous</button><span>{total} words · page {page}</span><button type="button" className={btn} disabled={page*25>=total} onClick={()=>setPage(p=>p+1)}>Next</button></div>
    {input&&<div className="border rounded p-4 space-y-4"><h3 className="font-semibold">{detail?"Manage word — "+detail.word.status:"New word"}</h3>
      <p className="text-xs text-gray-600"><Required/> Required field</p>
      <fieldset disabled={busy||detail?.word.status==="archived"} className="grid sm:grid-cols-2 gap-3">
        <label className="text-sm">Language<Required/><select required disabled={!!detail} className={field} value={input.languageId} onChange={e=>{update("languageId",e.target.value);setPending({});setEditorKey(k=>k+1);}}><option value="">Select language</option>{languages.map(l=><option key={l.id} value={l.id}>{l.title}</option>)}</select></label>
        {detail&&!isYoruba(languages.find(l=>l.id===input.languageId)?.title||"")&&<p className="text-sm text-amber-800">Saved language cannot be changed. If incorrect, archive the word and add it in the correct language.</p>}
        <label className="text-sm">Yorùbá spelling<Required/><input required className={field} value={input.yorubaText} onChange={e=>update("yorubaText",e.target.value)} placeholder="Ilé"/></label>
        <label className="text-sm">English meaning<Required/><input required className={field} value={input.englishGloss} onChange={e=>update("englishGloss",e.target.value)} placeholder="House"/></label>
        <label className="text-sm">Tones (Do Re Mi)<Required/><input required className={field} value={toneText} onChange={e=>{setToneText(e.target.value);setWordReviewed(false);}} placeholder="RE MI"/><span className="block text-xs text-gray-600">Separate tones with spaces. Any capitalization works.</span></label>
        <div className="text-sm"><p>Phonetic pronunciation (automatic)</p><p className="text-gray-600">{dirty?"Generated when you save, if spelling and tones agree.":detail?.word.phoneticGuide||"No guide available. Check spelling and tones; use the authentic recording."}</p></div>
        <details className="sm:col-span-2"><summary className="cursor-pointer text-sm">Different meaning (optional)</summary><label className="block text-sm mt-2">Meaning distinction<input className={field} value={input.senseKey==="general"?"":input.senseKey} placeholder="Leave blank for ordinary meaning" onChange={e=>update("senseKey",e.target.value||"general")}/></label></details>
      </fieldset>
      {detail?.word.status!=="archived"&&<>
        <h4 className="font-semibold">Media</h4><p className="text-sm">Choose files (up to 25 MB each). MP4 files are supported; only the pronunciation audio is uploaded. One validated recording is required for approval; both voices are encouraged.</p>
        <div className="grid md:grid-cols-3 gap-3">{slots.map(slot=><MediaSlot key={editorKey+"-"+slot.key} slot={slot} languageId={input.languageId} selection={pending[slot.key]} disabled={busy} onSelect={s=>select(slot.key,s)}/>)}</div>
        <button type="button" className={primary+" w-full"} disabled={busy} onClick={()=>void saveWord()}>{busy&&progress?progress:"Save Word"}</button>
        {progress&&<p role="status" className="text-sm">{progress}</p>}
      </>}
      {detail&&<>
        <h4 className="font-semibold">Review saved media</h4>
        {!detail.media.length&&<p className="text-sm">No saved media yet.</p>}
        {detail.media.map(m=><div key={m.id} className="border rounded p-3 space-y-2 text-sm"><p>{m.kind==="image"?"Image":m.voice+" pronunciation"} · {m.status}</p>{m.kind==="audio"?<audio controls preload="none" src={m.url} className="w-full"/>:<a href={m.url} target="_blank" rel="noreferrer" className="underline">Preview image</a>}
        {m.status!=="approved"&&<label className="flex gap-2"><input type="checkbox" checked={!!reviews[m.id]} disabled={busy||dirty||hasPending} onChange={e=>setReviews(r=>({...r,[m.id]:e.target.checked}))}/>I reviewed this media and confirm it matches the word{m.kind==="audio"?", including the voice":""}.</label>}
        <div className="flex flex-wrap gap-2">{(["approved","draft","rejected"] as const).map(s=><button key={s} type="button" className={btn} disabled={busy||dirty||hasPending||s===m.status||detail.word.status==="archived"||(s==="approved"&&!reviews[m.id])} onClick={()=>mediaStatus(m.id,m.version,s)}>{s==="approved"?"Approve media":s==="draft"?"Return to draft":"Reject"}</button>)}</div></div>)}
        <h4 className="font-semibold">Word approval</h4>
        {detail.word.status==="draft"&&<label className="flex gap-2 text-sm"><input type="checkbox" checked={wordReviewed} disabled={busy||dirty||hasPending} onChange={e=>setWordReviewed(e.target.checked)}/>I verified the spelling, meaning, tones and at least one approved pronunciation recording.</label>}
        <div className="flex flex-wrap gap-2"><button type="button" className={primary} disabled={busy||dirty||hasPending||detail.word.status!=="draft"||!wordReviewed||!detail.media.some(m=>m.kind==="audio"&&m.status==="approved")} onClick={()=>status("approved")}>Approve word</button><button type="button" className={btn} disabled={busy||dirty||hasPending||detail.word.status!=="approved"} onClick={()=>status("draft")}>Return to draft</button><button type="button" className={btn} disabled={busy||dirty||hasPending||detail.word.status==="archived"||!!detail.uses.length||!!detail.breakdownCount} onClick={()=>status("archived")}>Archive word</button></div>
        <p className="text-sm">Step assignments: {detail.uses.length} · Bite breakdowns: {detail.breakdownCount}</p>{detail.uses.map(u=><p className="text-xs" key={u.id}>{u.journey} / {u.title} ({u.approved?"approved":"draft"})</p>)}
      </>}
      {error&&<p role="alert" className="text-sm text-red-700">{error}</p>}{notice&&<p role="status" className="text-sm text-green-700">{notice}</p>}
      <button type="button" className={btn} disabled={busy} onClick={()=>{if(!canLeave())return;reset();setInput(null);setDetail(null);}}>Close editor</button>
    </div>}
  </section>;
}


