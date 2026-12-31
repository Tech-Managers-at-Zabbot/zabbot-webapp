import { CLOUDINARY_CONFIG } from "@/types/interfaces";
import type { MediaInput } from "@/services/generalApi/lessons/foundation";

export type FoundationMediaKind=MediaInput["kind"];
const CLOUD="dgotesgcy"; // Existing server-approved shared Zabbot cloud.
const LIMIT=25*1024*1024;
const extensions={image:["jpg","jpeg","png","webp"],audio:["mp3","wav","m4a","aac","ogg","flac"]};
const mime={image:["image/jpeg","image/png","image/webp"],audio:["audio/mpeg","audio/mp3","audio/wav","audio/wave","audio/x-wav","audio/vnd.wave","audio/mp4","audio/m4a","audio/x-m4a","audio/aac","audio/ogg","audio/flac","audio/x-flac"]};
export const mediaAccept=(kind:FoundationMediaKind)=>extensions[kind].map(ext=>"."+ext).join(",");
export function validateFoundationFile(file:File,kind:FoundationMediaKind){
  const ext=file.name.split(".").pop()?.toLowerCase()??"";
  if(!extensions[kind].includes(ext)|| (file.type&&!mime[kind].includes(file.type)))throw Error("Select a supported "+kind+" file ("+mediaAccept(kind)+").");
  if(!file.size||file.size>LIMIT)throw Error("Choose a non-empty file no larger than 25 MB.");
}
export function validateFoundationUrl(value:unknown,kind:FoundationMediaKind):string {
  if(typeof value!=="string")throw Error("Cloudinary did not return a delivery URL.");
  const url=new URL(value);
  const prefix="/"+CLOUD+"/"+(kind==="audio"?"video":"image")+"/upload/";
  if(url.protocol!=="https:"||url.hostname!=="res.cloudinary.com"||url.port||url.username||url.password||url.search||url.hash||!url.pathname.startsWith(prefix)||url.pathname.length<=prefix.length)throw Error("Expected a delivery URL from the existing Zabbot Cloudinary cloud.");
  return value;
}
export async function uploadFoundationFile(file:File,kind:FoundationMediaKind,signal?:AbortSignal):Promise<string>{
  validateFoundationFile(file,kind);
  // Do not upload to the legacy fallback or any other cloud. Use the existing
  // Zabbot unsigned preset with unique public IDs; no API secrets in the browser.
  const configured=process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME;
  if(configured&&configured!==CLOUD)throw Error("Cloudinary cloud configuration does not match Foundation Vocabulary. Contact support.");
  const form=new FormData();
  // A unique incoming filename works with presets that disallow explicit
  // public IDs. Unsigned uploads cannot overwrite existing assets.
  const ext=file.name.split(".").pop()!.toLowerCase();
  form.append("file",file,"foundation-"+crypto.randomUUID()+"."+ext);
  form.append("upload_preset",CLOUDINARY_CONFIG.uploadPreset);
  const resource=kind==="audio"?"video":"image";
  const res=await fetch("https://api.cloudinary.com/v1_1/"+CLOUD+"/"+resource+"/upload",{method:"POST",body:form,signal,credentials:"omit"});
  if(!res.ok)throw Error("Cloudinary upload failed ("+res.status+"). Check the existing upload preset and file format.");
  const result=await res.json() as {secure_url?:unknown;resource_type?:unknown;format?:unknown;existing?:unknown};
  if(result.existing===true)throw Error("Cloudinary returned an existing asset instead of a new upload. No media was attached.");
  if(result.resource_type!==resource)throw Error("Cloudinary returned an unexpected resource type.");
  return validateFoundationUrl(result.secure_url,kind);
}
// Cloudinary's existing media preset may deliver WAV uploads as WebM/Opus
// (audio-only Matroska). A video/webm header alone cannot distinguish this
// from a video clip. Inspect the bounded EBML Tracks table before accepting it.
const webmTypes=new Set(["audio/webm","video/webm","audio/x-matroska","video/x-matroska","application/octet-stream"]);
type EbmlElement={id:number;start:number;end:number;unknown:boolean};
function ebmlElement(bytes:Uint8Array,at:number,limit:number):EbmlElement{
  const vint=(offset:number,isId:boolean)=>{
    if(offset>=limit||!bytes[offset])throw Error("Invalid EBML header");
    let mask=128,width=1;
    while(!(bytes[offset]&mask)){mask>>=1;width++;}
    if(width>(isId?4:8)||offset+width>limit)throw Error("Invalid EBML element");
    let value=isId?bytes[offset]:bytes[offset]& (mask-1);
    let unknown=!isId&&value===mask-1;
    for(let i=1;i<width;i++){const b=bytes[offset+i];unknown=unknown&&b===255;value=value*256+b;}
    if(!unknown&&!Number.isSafeInteger(value))throw Error("Invalid EBML size");
    return {value,width,unknown};
  };
  const id=vint(at,true);
  const size=vint(at+id.width,false);
  const start=at+id.width+size.width,end=size.unknown?limit:start+size.value;
  if(end>limit||end<start)throw Error("Truncated EBML element");
  return {id:id.value,start,end,unknown:size.unknown};
}
export function isAudioOnlyWebm(bytes:Uint8Array):boolean{
  try{
    const header=ebmlElement(bytes,0,bytes.length);
    if(header.id!==0x1a45dfa3||header.unknown)return false;
    let position=header.end;
    // A finite Void or CRC can precede Segment.
    while(position<bytes.length){
      const segment=ebmlElement(bytes,position,bytes.length);
      if(segment.id!==0x18538067){
        if(segment.unknown||![0xec,0xbf].includes(segment.id))return false;
        position=segment.end;continue;
      }
      for(let at=segment.start;at<segment.end;){
        const child=ebmlElement(bytes,at,segment.end);
        if(child.unknown)return false; // cannot safely skip an unknown-length element
        if(child.id===0x1654ae6b){
          let audioTracks=0;
          for(let t=child.start;t<child.end;){
            const entry=ebmlElement(bytes,t,child.end);
            if(entry.unknown)return false;
            if(entry.id===0xae){
              let trackType:number|undefined;
              for(let a=entry.start;a<entry.end;){
                const field=ebmlElement(bytes,a,entry.end);
                if(field.unknown)return false;
                if(field.id===0x83){
                  if(trackType!==undefined||field.end-field.start!==1)return false;
                  trackType=bytes[field.start];
                }
                a=field.end;
              }
              if(trackType!==2)return false; // Every track must be audio.
              audioTracks++;
            }
            t=entry.end;
          }
          return audioTracks>0;
        }
        at=child.end;
      }
      return false;
    }
    return false;
  }catch{return false;}
}
export async function verifyFoundationDelivery(url:string,kind:FoundationMediaKind,signal?:AbortSignal):Promise<string>{
  const canonical=validateFoundationUrl(url,kind);
  // Hash the actual delivered bytes, not the original local file: Cloudinary
  // may transform incoming bytes. Do not attach an unverified automatic hash.
  const res=await fetch(canonical,{signal,credentials:"omit",redirect:"error",cache:"no-store"});
  if(!res.ok)throw Error("Cloudinary delivery could not be verified ("+res.status+").");
  const type=(res.headers.get("content-type")||"").split(";")[0].trim().toLowerCase();
  const webm=kind==="audio"&&/\.(webm|mka)$/i.test(new URL(canonical).pathname)&&webmTypes.has(type);
  if(!webm&&!mime[kind].includes(type)&&!(kind==="audio"&&type==="application/octet-stream"&&!/\.(webm|mka)$/i.test(new URL(canonical).pathname)))throw Error("Cloudinary delivery has an unexpected media type ("+(type||"missing") +").");
  const length=Number(res.headers.get("content-length")||0);
  if(length>LIMIT)throw Error("Delivered file exceeds 25 MB.");
  if(!res.body)throw Error("Cloudinary did not return media bytes.");
  const reader=res.body.getReader();let total=0;const chunks:Uint8Array[]=[];
  try{
    while(true){const {value,done}=await reader.read();if(done)break;if(value){total+=value.byteLength;if(total>LIMIT){await reader.cancel();throw Error("Delivered file exceeds 25 MB.");}chunks.push(value);}}
  }finally{reader.releaseLock();}
  if(!total)throw Error("Cloudinary returned an empty file.");
  const bytes=new Uint8Array(total);let offset=0;for(const chunk of chunks){bytes.set(chunk,offset);offset+=chunk.byteLength;}
  if(webm&&!isAudioOnlyWebm(bytes))throw Error("Cloudinary WebM delivery is not confirmed as audio-only.");
  const hash=await crypto.subtle.digest("SHA-256",bytes);
  return Array.from(new Uint8Array(hash),v=>v.toString(16).padStart(2,"0")).join("");
}
export function normalizeFoundationTones(value:string):string[]{
  const labels=value.trim().split(/\s+/).filter(Boolean).map(t=>t.toLowerCase());
  if(!labels.length||labels.length>100||labels.some(t=>!["do","re","mi"].includes(t)))throw Error("Tones are required. Enter Do, Re or Mi, separated by spaces (any capitalization).");
  return labels.map(t=>t[0].toUpperCase()+t.slice(1));
}

