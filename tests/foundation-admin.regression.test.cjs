const test=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path"),ts=require("typescript");
const root=path.resolve(__dirname,"..");
const read=f=>fs.readFileSync(path.join(root,f),"utf8");
const apiSource=read("services/generalApi/lessons/foundation.ts");
const editor=read("components/admin/vocabulary/FoundationLinksEditor.tsx");
const master=read("components/admin/vocabulary/FoundationVocabulary.tsx");
let calls=[];
const axios={get:async(url,config)=>{calls.push({url,config});return {data:{data:{}}};},post:async(url,body)=>{calls.push({url,body});return {data:{data:{}}};},put:async(url,body)=>{calls.push({url,body});return {data:{data:{}}};}};
const mod={exports:{}};
const result=ts.transpileModule(apiSource,{compilerOptions:{target:ts.ScriptTarget.ES2020,module:ts.ModuleKind.CommonJS,esModuleInterop:true}});
new Function("require","module","exports",result.outputText)(name=>{assert.equal(name,"../../axiosInstance");return axios;},mod,mod.exports);
const api=mod.exports.foundation;
test("only separate admin endpoints are used; independent controls save booleans and revisions",async()=>{calls=[];await api.context("step","s");await api.context("bite","b");await api.save("step","s",false,[{wordId:"w"}],"revision");await api.save("bite","b",true,[],"other");assert.deepEqual(calls.map(c=>c.url),["/lessons/admin/foundation/steps/s","/lessons/admin/foundation/bites/b","/lessons/admin/foundation/steps/s","/lessons/admin/foundation/bites/b"]);assert.deepEqual(calls[2].body,{enabled:false,links:[{wordId:"w"}],revision:"revision"});assert.equal(calls[3].body.enabled,true);});
test("separate vocabulary catalogue and per-step and per-bite controls; no learner component changes",()=>{assert.match(read("app/admin/vocabulary/page.tsx"),/mode==="foundation" \? <FoundationVocabulary/);assert.match(read("components/admin/courses/LessonsTab.tsx"),/scope="step" id=\{lesson.id\}/);assert.match(read("components/admin/courses/EditContentForm.tsx"),/scope="bite" id=\{content.id\}/);assert.match(editor,/useState\(false\)/);assert.match(editor,/Disabling retains assignments/);assert.match(editor,/approved:false/);});
test("review workflow explicit and approval separate from draft attach",async()=>{calls=[];await api.wordStatus("w","approved",1,"review");await api.addMedia("w",{kind:"audio"});await api.mediaStatus("w","m","approved",2,"verified");assert.deepEqual(calls.map(c=>c.url),["/lessons/admin/foundation/words/w/status","/lessons/admin/foundation/words/w/media","/lessons/admin/foundation/words/w/media/m/status"]);assert.match(master,/Save Word/);assert.match(master,/Approve word/);assert.doesNotMatch(master,/Verified SHA-256/);});
const helperSource=read("lib/lessons/foundationAdminMedia.ts");
const helperModule={exports:{}};
new Function("require","module","exports",ts.transpileModule(helperSource,{compilerOptions:{target:ts.ScriptTarget.ES2020,module:ts.ModuleKind.CommonJS,esModuleInterop:true}}).outputText)(name=>{assert.equal(name,"@/types/interfaces");return {CLOUDINARY_CONFIG:{uploadPreset:"test-preset"}};},helperModule,helperModule.exports);
const helper=helperModule.exports;
test("required fields, hidden technical fields and any capitalization",()=>{
 assert.deepEqual(helper.normalizeFoundationTones("RE mi dO"),["Re","Mi","Do"]);
 assert.throws(()=>helper.normalizeFoundationTones("FA"),/Tones are required/);
 for(const label of ["Language","Yorùbá spelling","English meaning","Tones (Do Re Mi)"])assert.ok(master.includes(label+"<Required/>"));
 for(const label of ["Stable key (optional)","Existing source record ID","Verified SHA-256","Review evidence","Attach draft media"])assert.ok(!master.includes(label));
 assert.match(master,/Phonetic pronunciation \(automatic\)/);
 assert.match(editor,/Word as used in this Bite<span[^>]*> \*<\/span><input required/);
});
test("local upload uses verified shared cloud and existing preset, unique filename, no secret or overwrite; hashes actual delivery",async()=>{
 const {File}=require("node:buffer");const {createHash}=require("node:crypto");
 const file=new File([Buffer.from("original")],"ile.mp3",{type:"audio/mpeg"});
 const bytes=Buffer.from("actual delivered bytes");
 const url="https://res.cloudinary.com/dgotesgcy/video/upload/v1/ile.mp3";
 const prior=global.fetch,configured=process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME;let requests=[];
 delete process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME;
 try {
  global.fetch=async (urlOrEndpoint,opts)=>{requests.push([urlOrEndpoint,opts]);return opts.method==="POST"?new Response(JSON.stringify({secure_url:url,resource_type:"video"}),{status:200,headers:{"content-type":"application/json"}}):new Response(bytes,{status:200,headers:{"content-type":"audio/mpeg"}});};
  const uploaded=await helper.uploadFoundationFile(file,"audio");assert.equal(uploaded,url);
  const sha=await helper.verifyFoundationDelivery(uploaded,"audio");
  assert.equal(sha,createHash("sha256").update(bytes).digest("hex"));assert.notEqual(sha,createHash("sha256").update("original").digest("hex"));
  assert.equal(requests[0][0],"https://api.cloudinary.com/v1_1/dgotesgcy/video/upload");assert.equal(requests[0][1].body.get("upload_preset"),"test-preset");
  assert.match(requests[0][1].body.get("file").name,/^foundation-[0-9a-f-]+\.mp3$/);
  assert.equal(requests[0][1].body.has("api_secret"),false);assert.equal(requests[0][1].body.has("overwrite"),false);
  assert.equal(requests[1][0],url);assert.equal(requests[1][1].cache,"no-store");assert.equal(requests[1][1].redirect,"error");
  await assert.rejects(helper.uploadFoundationFile(new File(["x"],"virus.exe",{type:"application/octet-stream"}),"audio"),/supported/);
  await assert.rejects(helper.verifyFoundationDelivery("https://other.example/image.png","image"),/Zabbot Cloudinary/);
  process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME="other";
  await assert.rejects(helper.uploadFoundationFile(file,"audio"),/configuration/);assert.equal(requests.length,2);
 }finally{global.fetch=prior;if(configured===undefined)delete process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME;else process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME=configured;}
});
test("one save uploads, verifies and attaches; retains uploaded URL for retry and separates approval",()=>{
 assert.match(master,/uploadFoundationFile\(selected.file,slot.kind\)/);
 assert.match(master,/selected=\{\.\.\.selected,url,file:undefined\}/);
 assert.match(master,/verifyFoundationDelivery\(url,slot.kind\)/);
 assert.match(master,/foundation.addMedia\(saved.word.id/);
 assert.match(master,/saved.media.some/);
 assert.match(master,/Select Save Word to retry/);
 assert.match(master,/status==="approved"/);
 assert.match(master,/Female pronunciation/);assert.match(master,/Male pronunciation/);
});
test("existing media picker uses admin endpoint without typed identifiers",async()=>{
 calls=[];await api.mediaSources("lang","audio","female","house");
 assert.equal(calls[0].url,"/lessons/admin/foundation/media-sources");
 assert.deepEqual(calls[0].config.params,{languageId:"lang",kind:"audio",voice:"female",q:"house"});
 assert.match(master,/Reuse existing media/);
});


test("Cloudinary WebM delivery verifies audio-only tracks and hashes actual bytes; rejects video or malformed bytes",async()=>{
 const {createHash}=require("node:crypto");
 // EBML header, Segment, Tracks, TrackEntry, TrackType. TrackType 2=audio, 1=video.
 const el=(id,body)=>Buffer.concat([Buffer.from(id),Buffer.from([0x80|body.length]),body]);
 const track=type=>el([0xae],el([0x83],Buffer.from([type])));
 const fixture=(...types)=>Buffer.concat([el([0x1a,0x45,0xdf,0xa3],Buffer.alloc(0)),el([0x18,0x53,0x80,0x67],el([0x16,0x54,0xae,0x6b],Buffer.concat(types.map(track))))]);
 const audio=fixture(2),video=fixture(2,1),url="https://res.cloudinary.com/dgotesgcy/video/upload/v1/recording.webm";
 assert.equal(helper.isAudioOnlyWebm(audio),true);
 assert.equal(helper.isAudioOnlyWebm(video),false);
 assert.equal(helper.isAudioOnlyWebm(fixture(1)),false);
 assert.equal(helper.isAudioOnlyWebm(fixture()),false);
 assert.equal(helper.isAudioOnlyWebm(Buffer.from("not a container")),false);
 assert.equal(helper.isAudioOnlyWebm(audio.subarray(0,audio.length-1)),false);
 const prior=global.fetch;
 try{
  for(const type of ["audio/webm","video/webm","audio/x-matroska","application/octet-stream"]){
   global.fetch=async()=>new Response(audio,{headers:{"content-type":type}});
   assert.equal(await helper.verifyFoundationDelivery(url,"audio"),createHash("sha256").update(audio).digest("hex"));
  }
  global.fetch=async()=>new Response(video,{headers:{"content-type":"video/webm"}});
  await assert.rejects(helper.verifyFoundationDelivery(url,"audio"),/not confirmed as audio-only/);
  global.fetch=async()=>new Response("not audio",{headers:{"content-type":"video/mp4"}});
  await assert.rejects(helper.verifyFoundationDelivery(url,"audio"),/unexpected media type/);
 }finally{global.fetch=prior;}
});


test("catalogue excludes archived by default, supports explicit toggle and closes archived editor",async()=>{
 calls=[];await api.words("house","lang",1);await api.words("house","lang",1,undefined,true);
 assert.equal(calls[0].config.params.includeArchived,undefined);
 assert.equal(calls[1].config.params.includeArchived,"true");
 assert.match(master,/useState\(false\);\s*const \[detail/);
 assert.match(master,/Show archived words/);
 assert.match(master,/foundation.words\(q,language,page,abort.signal,includeArchived\)/);
 assert.match(master,/d.word.status==="archived"&&!includeArchived/);
 assert.match(master,/setItems\(old=>old.filter\(w=>w.id!==d.word.id\)\)/);
 assert.match(master,/Math.ceil\(r.total\/25\)/);
});
