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
export async function verifyFoundationDelivery(url:string,kind:FoundationMediaKind,signal?:AbortSignal):Promise<string>{
  const canonical=validateFoundationUrl(url,kind);
  // Hash the actual delivered bytes, not the original local file: Cloudinary
  // may transform incoming bytes. Do not attach an unverified automatic hash.
  const res=await fetch(canonical,{signal,credentials:"omit",redirect:"error",cache:"no-store"});
  if(!res.ok)throw Error("Cloudinary delivery could not be verified ("+res.status+").");
  const type=(res.headers.get("content-type")||"").split(";")[0].toLowerCase();
  if(!mime[kind].includes(type)&&!(kind==="audio"&&type==="application/octet-stream"))throw Error("Cloudinary delivery has an unexpected media type.");
  const length=Number(res.headers.get("content-length")||0);
  if(length>LIMIT)throw Error("Delivered file exceeds 25 MB.");
  if(!res.body)throw Error("Cloudinary did not return media bytes.");
  const reader=res.body.getReader();let total=0;const chunks:Uint8Array[]=[];
  try{
    while(true){const {value,done}=await reader.read();if(done)break;if(value){total+=value.byteLength;if(total>LIMIT){await reader.cancel();throw Error("Delivered file exceeds 25 MB.");}chunks.push(value);}}
  }finally{reader.releaseLock();}
  if(!total)throw Error("Cloudinary returned an empty file.");
  const bytes=new Uint8Array(total);let offset=0;for(const chunk of chunks){bytes.set(chunk,offset);offset+=chunk.byteLength;}
  const hash=await crypto.subtle.digest("SHA-256",bytes);
  return Array.from(new Uint8Array(hash),v=>v.toString(16).padStart(2,"0")).join("");
}
export function normalizeFoundationTones(value:string):string[]{
  const labels=value.trim().split(/\s+/).filter(Boolean).map(t=>t.toLowerCase());
  if(!labels.length||labels.length>100||labels.some(t=>!["do","re","mi"].includes(t)))throw Error("Tones are required. Enter Do, Re or Mi, separated by spaces (any capitalization).");
  return labels.map(t=>t[0].toUpperCase()+t.slice(1));
}
