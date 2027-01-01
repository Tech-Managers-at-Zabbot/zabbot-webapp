const test=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path"),ts=require("typescript");
const root=path.resolve(__dirname,".."),read=f=>fs.readFileSync(path.join(root,f),"utf8");
function load(file,stubs={}){const r=ts.transpileModule(read(file),{compilerOptions:{target:ts.ScriptTarget.ES2020,module:ts.ModuleKind.CommonJS,esModuleInterop:true,jsx:ts.JsxEmit.ReactJSX},reportDiagnostics:true});assert.deepEqual(r.diagnostics.filter(d=>d.category===ts.DiagnosticCategory.Error),[]);const m={exports:{}};new Function("require","module","exports",r.outputText)(name=>{if(Object.hasOwn(stubs,name))return stubs[name];throw Error("Unexpected "+name);},m,m.exports);return m.exports;}
const tones=load("lib/lessons/yorubaPronunciation.ts"),lib=load("lib/lessons/foundationVocabulary.ts",{"./yorubaPronunciation":tones});
const audio={id:"a",kind:"audio",voice:"female",url:"https://res.cloudinary.com/dgotesgcy/video/upload/v1/ile.mp3"};
const word={id:"w",yorubaText:"Ilé",englishGloss:"House",tones:["Re","Mi"],displayOrder:1,phoneticGuide:"ee-leh",media:[audio]};
const sharedMedia=read("components/lessons/FoundationWordMedia.tsx"),mediaStubs={FoundationWordImage:()=>null,FoundationWordPronunciation:()=>null};
const page=read("app/lesson/[courseId]/[lessonId]/learn-intro/page.tsx"),ui=read("components/lessons/FoundationVocabulary.tsx");
test("accept one validated recording, both validated voices, optional image, sort by assignment",()=>{const word2={...word,id:"w2",displayOrder:2,media:[audio,{...audio,id:"m",voice:"male",url:audio.url+"2"}]};assert.deepEqual(lib.parseFoundationResponse({lessonId:"step",words:[word2,word]},"step"),[word,word2]);assert.deepEqual(lib.parseFoundationResponse({lessonId:"step",words:[]},"step"),[]);});
test("reject wrong Step, malformed media, missing audio, duplicate positions/IDs and invalid tones",()=>{for(const value of [{lessonId:"wrong",words:[word]},{lessonId:"step",words:[{...word,media:[]}]},{lessonId:"step",words:[{...word,media:[{...audio,url:"https://evil.example/a.mp3"}]}]},{lessonId:"step",words:[word,word]},{lessonId:"step",words:[{...word,tones:["Mi","Bad"]}]}])assert.throws(()=>lib.parseFoundationResponse(value,"step"));});
test("only align approved tones when consistent with spelling; preserve diacritics",()=>{const p=lib.alignedFoundationTones(word);assert.equal(p.words.flat().map(l=>l.text).join(""),"Ilé");assert.equal(p.words.flat().filter(l=>l.tone).map(l=>l.tone).join(" "),"Re Mi");assert.equal(lib.alignedFoundationTones({...word,tones:["Mi","Re"]}),null);const p2=lib.alignedFoundationTones({...word,yorubaText:"Ọmọ",tones:["Re","Re"]});assert.equal(p2.words.flat().map(l=>l.text).join(""),"Ọmọ");});
test("API GET uses exact lesson ID and abort signal, no writes",async()=>{let request;const api=load("services/generalApi/lessons/foundationLearner.ts",{"../../axiosInstance":{get:async(url,options)=>{request={url,options};return{data:{data:{lessonId:"step",words:[word]}}};}},"@/lib/lessons/foundationVocabulary":lib});const signal=new AbortController().signal;assert.deepEqual(await api.getLearnerFoundationVocabulary("step",signal),[word]);assert.deepEqual(request,{url:"/lessons/lessons/step/foundation-vocabulary",options:{signal}});});
test("query keys isolate identity, Step and entitlement; UI hides unapproved/stale data and revalidates",()=>{assert.notDeepEqual(lib.foundationQueryKey("a","s","granted"),lib.foundationQueryKey("b","s","granted"));assert.notDeepEqual(lib.foundationQueryKey("a","s","granted"),lib.foundationQueryKey("a","other","granted"));assert.notDeepEqual(lib.foundationQueryKey("a","s","granted"),lib.foundationQueryKey("a","s","denied"));assert.match(ui,/gcTime:0/);assert.match(ui,/query\.isSuccess\?query.data:undefined/);assert.match(ui,/if\(!open&&!words\?\.length\)return null/);assert.match(ui,/refetchOnWindowFocus:"always"/);assert.match(ui,/refetchInterval:open\?30000:false/);});
test("optional intro component leaves existing Start Now unchanged and never writes progress/points",()=>{assert.match(page,/<FoundationVocabulary key=\{lesson.id\} lessonId=\{lesson.id\}/);assert.match(page,/Start Now/);assert.match(page,/router.push\(`\/lesson\/\$\{lesson\?\.courseId\}\/\$\{lesson\?\.id\}`\)/);assert.match(ui,/Skip practice/);assert.match(ui,/Finish practice/);assert.match(ui,/Back to Step/);assert.doesNotMatch(ui,/useLessonContext|useMutation|localStorage|sessionStorage|awardPoints|completeGoal|autoPlay/i);assert.match(ui,/<FoundationWordPronunciation word=\{word\}/);assert.match(sharedMedia,/<audio ref=.*preload="none"/);assert.match(sharedMedia,/audio\?\.pause\(\)/);assert.match(sharedMedia,/key=\{JSON.stringify\(recordings.map/);});
test("rendered optional tile is absent for no eligible words/denied learner, and preserves successful same-scope cards during refetch",()=>{
 let user={id:"u",role:"user"},state="granted",slots=[],cursor=0,queryValue={isSuccess:true,isFetching:false,data:[]},refetches=0;
 const element=(type,props)=>({type,props});
 const react={useState:initial=>{const i=cursor++;if(!(i in slots))slots[i]=initial;return[slots[i],v=>slots[i]=typeof v==="function"?v(slots[i]):v];},useEffect:()=>{},useId:()=>"heading",useRef:()=>({current:null})};
 const Component=load("components/lessons/FoundationVocabulary.tsx",{"./FoundationWordMedia":mediaStubs,"react":react,"react/jsx-runtime":{jsx:element,jsxs:element},"@tanstack/react-query":{useQuery:()=>({...queryValue,refetch:()=>{refetches++;}})},"@/contexts/UserContext":{useUser:()=>({userDetails:user})},"@/lib/subscription-gating/useSubscriptionEntitlement":{useSubscriptionEntitlement:()=>({state,entitlement:null})},"@/lib/subscription-gating/freePreview":{isFreePreviewLesson:id=>id==="free"},"@/lib/lessons/foundationVocabulary":lib,"@/services/generalApi/lessons/foundationLearner":{getLearnerFoundationVocabulary:()=>{throw Error("No network");}}}).default;
 const tree=()=>{cursor=0;const wrapper=Component({lessonId:"premium"});return wrapper?wrapper.type(wrapper.props):null;};
 const nodes=x=>x==null||typeof x==="boolean"?[]:Array.isArray(x)?x.flatMap(nodes):typeof x==="string"||typeof x==="number"?[x]:[x,...nodes(x.props?.children)];
 assert.equal(tree(),null);
 state="denied";queryValue={isSuccess:true,isFetching:false,data:[word]};assert.equal(tree(),null);
 state="granted";let view=tree();const explore=nodes(view).find(n=>n?.type==="button"&&String(n.props.children).includes("Explore"));
 assert.ok(explore);explore.props.onClick();assert.equal(refetches,1);
 queryValue={isSuccess:true,isFetching:true,data:[word]};view=tree();assert.ok(!nodes(view).includes("Checking Foundation Vocabulary…"));assert.ok(nodes(view).some(n=>n?.type?.name==="WordCard"));
 queryValue={isSuccess:false,isError:true,isFetching:false,data:[word]};view=tree();assert.ok(!nodes(view).some(n=>n?.type?.name==="WordCard"));
 queryValue={isSuccess:true,isFetching:false,data:[word]};view=tree();assert.ok(nodes(view).some(n=>n?.type?.name==="WordCard"));const skip=nodes(view).find(n=>n?.type==="button"&&n.props.children==="Skip practice");skip.props.onClick();view=tree();assert.ok(!nodes(view).some(n=>n?.type?.name==="WordCard"));
 user={id:"",role:"user"};assert.equal(tree(),null);
});


const breakdownWord={...word,surfaceForm:"Ilé",contextGloss:"home"};
const breakdownUi=read("components/lessons/UnderstandWords.tsx"),normal=read("components/lessons/contents/NormalContent.tsx");
test("breakdown envelope binds exact Step and Bite, accepts ordered repeated master words, rejects invalid rows",()=>{
 const later={...breakdownWord,displayOrder:3,surfaceForm:"ilé"};
 assert.deepEqual(lib.parseBiteBreakdownResponse({lessonId:"step",contentId:"bite",words:[later,breakdownWord]},"step","bite"),[breakdownWord,later]);
 for(const bad of [{lessonId:"other",contentId:"bite",words:[breakdownWord]},{lessonId:"step",contentId:"other",words:[breakdownWord]},{lessonId:"step",contentId:"bite",words:[breakdownWord,breakdownWord]},{lessonId:"step",contentId:"bite",words:[{...breakdownWord,surfaceForm:""}]},{lessonId:"step",contentId:"bite",words:[{...breakdownWord,media:[]}]}])assert.throws(()=>lib.parseBiteBreakdownResponse(bad,"step","bite"));
 assert.deepEqual(lib.parseBiteBreakdownResponse({lessonId:"step",contentId:"bite",words:[]},"step","bite"),[]);
});
test("breakdown uses scoped GET, distinct cache key, and normal Bite placement without progress writes",async()=>{
 let request;const api=load("services/generalApi/lessons/foundationLearner.ts",{"../../axiosInstance":{get:async(url,options)=>{request={url,options};return{data:{data:{lessonId:"step",contentId:"bite",words:[breakdownWord]}}};}},"@/lib/lessons/foundationVocabulary":lib});
 const signal=new AbortController().signal;assert.deepEqual(await api.getLearnerBiteBreakdown("step","bite",signal),[breakdownWord]);
 assert.deepEqual(request,{url:"/lessons/lessons/step/bites/bite/word-breakdown",options:{signal}});
 assert.notDeepEqual(lib.biteBreakdownQueryKey("a","s","b","granted"),lib.biteBreakdownQueryKey("a","s","other","granted"));
 assert.notDeepEqual(lib.biteBreakdownQueryKey("a","s","b","granted"),lib.biteBreakdownQueryKey("a","s","b","denied"));
 assert.match(normal,/!content.isGrammarRule && typeof content.lessonId/);assert.match(normal,/<UnderstandWords key=\{content.lessonId\+":"\+content.id\}/);
 assert.ok(normal.indexOf("<OptionalBiteGuide")<normal.indexOf("<UnderstandWords"));
 assert.match(breakdownUi,/Understand the Words/);assert.match(breakdownUi,/Base word:/);assert.match(breakdownUi,/contextGloss\|\|word.englishGloss/);
 assert.match(breakdownUi,/query.isSuccess\?query.data:undefined/);assert.match(breakdownUi,/gcTime:0/);assert.match(breakdownUi,/aria-expanded=\{open\}/);assert.match(breakdownUi,/<FoundationWordPronunciation word=\{word\} breakdown/);assert.match(sharedMedia,/preload="none"/);assert.match(sharedMedia,/audio\?\.pause\(\)/);
 assert.doesNotMatch(breakdownUi,/useLessonContext|useMutation|localStorage|sessionStorage|awardPoints|completeGoal|autoPlay/i);
});
test("breakdown keeps open and closed state during same-scope refetch, removes rows on failure or denial",()=>{
 let user={id:"u",role:"user"},state="granted",slots=[],cursor=0,queryValue={isSuccess:true,isFetching:false,data:[]},refetches=0;
 const element=(type,props)=>({type,props});
 const react={useState:initial=>{const i=cursor++;if(!(i in slots))slots[i]=initial;return[slots[i],v=>slots[i]=typeof v==="function"?v(slots[i]):v];},useEffect:()=>{},useId:()=>"panel",useRef:()=>({current:null})};
 const Component=load("components/lessons/UnderstandWords.tsx",{"./FoundationWordMedia":mediaStubs,"react":react,"react/jsx-runtime":{jsx:element,jsxs:element},"@tanstack/react-query":{useQuery:()=>({...queryValue,refetch:()=>{refetches++;}})},"@/contexts/UserContext":{useUser:()=>({userDetails:user})},"@/lib/subscription-gating/useSubscriptionEntitlement":{useSubscriptionEntitlement:()=>({state,entitlement:null})},"@/lib/subscription-gating/freePreview":{isFreePreviewLesson:id=>id==="free"},"@/lib/lessons/foundationVocabulary":lib,"@/services/generalApi/lessons/foundationLearner":{getLearnerBiteBreakdown:()=>{throw Error("No network");}}}).default;
 const tree=()=>{cursor=0;const wrapper=Component({lessonId:"premium",contentId:"bite"});return wrapper?wrapper.type(wrapper.props):null;};
 const nodes=x=>x==null||typeof x==="boolean"?[]:Array.isArray(x)?x.flatMap(nodes):typeof x==="string"||typeof x==="number"?[x]:[x,...nodes(x.props?.children)];
 assert.equal(tree(),null);state="denied";queryValue={isSuccess:true,isFetching:false,data:[breakdownWord]};assert.equal(tree(),null);
 state="granted";let view=tree();let toggle=nodes(view).find(n=>n?.type==="button"&&n.props["aria-expanded"]===false);assert.ok(toggle);
 assert.ok(!nodes(view).some(n=>n?.type?.name==="BreakdownRow"));toggle.props.onClick();assert.equal(refetches,1);
 queryValue={isSuccess:true,isFetching:true,data:[breakdownWord]};view=tree();
 assert.ok(!nodes(view).includes("Checking word breakdown…"));assert.ok(nodes(view).some(n=>n?.type?.name==="BreakdownRow"));
 assert.ok(nodes(view).some(n=>n?.type==="button"&&n.props["aria-expanded"]===true));
 queryValue={isSuccess:false,isError:true,isFetching:false,data:[breakdownWord]};view=tree();
 assert.ok(nodes(view).includes("Word breakdown is unavailable. You can still continue this Bite."));
 assert.ok(!nodes(view).some(n=>n?.type?.name==="BreakdownRow"));
 queryValue={isSuccess:false,isError:true,isFetching:true,data:[breakdownWord]};view=tree();
 assert.ok(!nodes(view).some(n=>n?.type?.name==="BreakdownRow"));
 queryValue={isSuccess:true,isFetching:false,data:[breakdownWord]};view=tree();assert.ok(nodes(view).some(n=>n?.type?.name==="BreakdownRow"));
 toggle=nodes(view).find(n=>n?.type==="button"&&n.props["aria-expanded"]===true);toggle.props.onClick();assert.ok(!nodes(tree()).some(n=>n?.type?.name==="BreakdownRow"));
 queryValue={isSuccess:true,isFetching:true,data:[breakdownWord]};view=tree();
 assert.ok(nodes(view).some(n=>n?.type==="button"&&n.props["aria-expanded"]===false));
 assert.ok(!nodes(view).some(n=>n?.type?.name==="BreakdownRow"));
 queryValue={isSuccess:true,isFetching:false,data:[]};assert.equal(tree(),null);
 state="denied";queryValue={isSuccess:true,isFetching:false,data:[breakdownWord]};assert.equal(tree(),null);
 state="granted";user={id:"",role:"user"};assert.equal(tree(),null);
});

test("breakdown audio pauses audible Bite media and other breakdown recordings without stopping muted animation",()=>{
 const make=(breakdown=false,muted=false)=>({paused:false,muted,hasAttribute:()=>breakdown,pause(){this.paused=true;}});
 const main=make(),dialogue=make(),motion=make(false,true),a=make(true),b=make(true);
 lib.coordinateBiteBreakdownPlayback(a,[main,dialogue,motion,a,b]);
 assert.equal(main.paused,true);assert.equal(dialogue.paused,true);assert.equal(b.paused,true);assert.equal(a.paused,false);assert.equal(motion.paused,false);
 main.paused=false;lib.coordinateBiteBreakdownPlayback(main,[main,a,motion]);assert.equal(a.paused,true);assert.equal(motion.paused,false);
 assert.doesNotMatch(breakdownUi,/phoneticGuide|Show phonetic pronunciation/);
 assert.match(normal,/<OptionalBiteGuide/);
 assert.match(ui,/Show phonetic pronunciation/);
 assert.match(normal,/onPlayCapture/);
 const renderer=read("components/lessons/MediaRendererComponent.tsx");assert.match(renderer,/audio.addEventListener\('pause', handleAudioEnd\)/);
});


const image={id:"i",kind:"image",voice:"none",url:"https://res.cloudinary.com/dgotesgcy/image/upload/v1/house.jpg"};
const imageWord={...word,media:[audio,image]};
function mediaHarness(){
 let cursor=0,slots=[],cleanups=[];
 const element=(type,props,key)=>({type,props,key});
 const react={useState:initial=>{const i=cursor++;if(!(i in slots))slots[i]=initial;return[slots[i],v=>slots[i]=typeof v==="function"?v(slots[i]):v];},useRef:initial=>{const i=cursor++;if(!(i in slots))slots[i]={current:initial};return slots[i];},useEffect:fn=>{if(!cleanups.length)cleanups.push(fn);}};
 const components=load("components/lessons/FoundationWordMedia.tsx",{"react":react,"react/jsx-runtime":{jsx:element,jsxs:element,Fragment:"fragment"},"lucide-react":{Pause:"pause-icon",Volume2:"speaker-icon",X:"close-icon"}});
 const nodes=x=>x==null||typeof x==="boolean"?[]:Array.isArray(x)?x.flatMap(nodes):typeof x==="string"||typeof x==="number"?[x]:[x,...nodes(x.props?.children)];
 const render=(component,props)=>{cursor=0;return component(props);};
 return{components,render,nodes,reset:()=>{slots=[];cursor=0;cleanups=[];},cleanup:()=>cleanups.map(fn=>fn()).forEach(fn=>fn?.())};
}
test("compact optional thumbnail uses only approved response image, no placeholder or second image load until expanded",()=>{
 const h=mediaHarness(),C=h.components.FoundationWordImage;
 assert.equal(C({word}),null);
 const preview=C({word:imageWord,compact:true});
 let tree=h.render(preview.type,preview.props);
 let img=h.nodes(tree).filter(n=>n?.type==="img");
 assert.equal(img.length,1);assert.equal(img[0].props.src,image.url);assert.equal(img[0].props.alt,"House");
 const trigger=h.nodes(tree).find(n=>n?.type==="button"&&n.props["aria-label"]==="Enlarge image: House");
 assert.match(trigger.props.className,/h-20 w-20/);
 let opened=0,closed=0,focused=0;
 let dialog=h.nodes(tree).find(n=>n?.type==="dialog");
 dialog.props.ref.current={open:false,showModal(){this.open=true;opened++;},close(){this.open=false;closed++;}};
 trigger.props.ref.current={focus(){focused++;}};
 trigger.props.onClick();assert.equal(opened,1);
 tree=h.render(preview.type,preview.props);assert.equal(h.nodes(tree).filter(n=>n?.type==="img").length,2);
 h.nodes(tree).find(n=>n?.type==="button"&&n.props["aria-label"]==="Close image").props.onClick();assert.equal(closed,1);
 dialog.props.onClose();assert.equal(focused,1);
 tree=h.render(preview.type,preview.props);assert.equal(h.nodes(tree).filter(n=>n?.type==="img").length,1);
 img=h.nodes(tree).find(n=>n?.type==="img");img.props.onError();assert.equal(h.render(preview.type,preview.props),null);
});
test("practice picture remains prominent and both views use the shared compact media controls",()=>{
 const h=mediaHarness(),view=h.components.FoundationWordImage({word:imageWord});
 const tree=h.render(view.type,view.props);
 assert.match(h.nodes(tree).find(n=>n?.type==="img").props.className,/max-h-56/);
 assert.match(ui,/<FoundationWordImage word=\{word\}/);
 assert.match(breakdownUi,/<FoundationWordImage word=\{word\} compact/);
 assert.match(breakdownUi,/<FoundationWordPronunciation word=\{word\} breakdown/);
 assert.doesNotMatch(sharedMedia,/<audio[^>]*\bcontrols\b/);
});
test("standalone practice and breakdown share a single unlabeled speaker",()=>{
 const h=mediaHarness(),C=h.components.FoundationWordPronunciation;
 const male={...audio,id:"m",voice:"male",url:audio.url+"2"};
 for(const breakdown of [false,true])for(const w of [word,{...word,media:[audio,male]}]){
   h.reset();const tree=h.render(C,{word:w,breakdown});
   assert.ok(!h.nodes(tree).some(n=>n?.type==="select"||n?.type==="option"));
   assert.ok(!h.nodes(tree).some(n=>typeof n==="string"&&/female voice|male voice|base word pronunciation/i.test(n)));
   const player=h.nodes(tree).find(n=>n?.type?.name==="PronunciationPlayer");
   assert.deepEqual(player.props.randomRecordings,w.media);
   assert.equal(player.props.label,"pronunciation of Ilé");
 }
});
test("speaker plays on user click, pause/end reset the icon, and rejected playback shows an error",async()=>{
 const j=mediaHarness();const childNode=j.components.FoundationWordPronunciation({word,breakdown:true}).props.children;j.reset();
 let tree=j.render(childNode.type,childNode.props);
 let audioEl=j.nodes(tree).find(n=>n?.type==="audio"),click=j.nodes(tree).find(n=>n?.type==="button");
 let plays=0,pauses=0,reject=false;
 const fake={paused:true,error:null,play(){plays++;if(reject)return Promise.reject(Error("blocked"));this.paused=false;return Promise.resolve();},pause(){pauses++;this.paused=true;},load(){}};
 // Parent's state slot is not a ref; reset child hooks by first render above.
 audioEl.props.ref.current=fake;assert.equal(audioEl.props.preload,"none");assert.equal(audioEl.props.hidden,true);assert.equal(audioEl.props["data-word-breakdown-audio"],"true");
 click.props.onClick();await Promise.resolve();await Promise.resolve();
 tree=j.render(childNode.type,childNode.props);click=j.nodes(tree).find(n=>n?.type==="button");assert.match(click.props["aria-label"],/^Pause /);assert.equal(plays,1);
 click.props.onClick();assert.equal(pauses,1);
 tree=j.render(childNode.type,childNode.props);click=j.nodes(tree).find(n=>n?.type==="button");assert.match(click.props["aria-label"],/^Play /);
 audioEl.props.onEnded();tree=j.render(childNode.type,childNode.props);assert.match(j.nodes(tree).find(n=>n?.type==="button").props["aria-label"],/^Play /);
 reject=true;click.props.onClick();await Promise.resolve();await Promise.resolve();
 tree=j.render(childNode.type,childNode.props);assert.ok(j.nodes(tree).includes("Recording could not be played. Try again."));
 j.cleanup();assert.equal(pauses,2);
});

test("breakdown renders only one unlabeled-by-gender speaker, and chooses an approved recording on each new play", async()=>{
 const h=mediaHarness(), C=h.components.FoundationWordPronunciation;
 const male={...audio,id:"m",voice:"male",url:audio.url+"2"};
 const both={...word,media:[audio,male,image]};
 for(const w of [word,both,{...word,media:[male]}]){
   h.reset();const view=h.render(C,{word:w,breakdown:true});
   assert.ok(!h.nodes(view).some(n=>n?.type==="select"||n?.type==="option"));
   assert.ok(!h.nodes(view).some(n=>typeof n==="string"&&/female voice|male voice/i.test(n)));
   const player=h.nodes(view).find(n=>n?.type?.name==="PronunciationPlayer");
   h.reset();const tree=h.render(player.type,player.props);
   assert.equal(h.nodes(tree).filter(n=>n?.type==="button").length,1);
   assert.equal(h.nodes(tree).find(n=>n?.type==="button").props["aria-label"],"Play pronunciation of Ilé");
 }
 h.reset();const parent=h.render(C,{word:both,breakdown:true});
 const player=h.nodes(parent).find(n=>n?.type?.name==="PronunciationPlayer");h.reset();
 let tree=h.render(player.type,player.props);
 const played=[];
 const fake={src:audio.url,paused:true,currentTime:0,error:null,play(){played.push(this.src);this.paused=false;return Promise.resolve();},pause(){this.paused=true;},load(){}};
 const audioEl=h.nodes(tree).find(n=>n?.type==="audio");audioEl.props.ref.current=fake;
 const original=Math.random;
 try{
   for(const random of [0,0.99,0.99,0]){
     Math.random=()=>random;
     h.nodes(tree).find(n=>n?.type==="button").props.onClick();
     await Promise.resolve();await Promise.resolve();
     fake.paused=true;audioEl.props.onEnded();tree=h.render(player.type,player.props);
   }
   assert.deepEqual(played,[audio.url,male.url,male.url,audio.url]);
 }finally{Math.random=original;h.cleanup();}
});


test("original image reuse accepts only same-cloud original versioned images",()=>{
 const {originalImageUrl}=load("lib/lessons/originalImageUrl.ts");
 const cloud="dgotesgcy",url="https://res.cloudinary.com/dgotesgcy/image/upload/v1798600255/ZABBOT-J01-S03-B01-IMAGE-bcad81dc54b5.jpg";
 assert.equal(originalImageUrl(url,cloud),url);
 for(const bad of ["/_next/image?url="+url,"https://res.cloudinary.com/other/image/upload/v1/a.jpg",url+"?w=64",url.replace("/v1798600255/","/w_64/v1798600255/"),url.replace("/image/","/video/"),url.replace("https:","http:"),"https://evil.example/a.jpg",url.replace(".jpg",".mp4")])assert.equal(originalImageUrl(bad,cloud),null);
 const editor=read("components/admin/courses/EditContentForm.tsx");
 assert.match(editor,/Copy original image URL/);
 assert.match(editor,/navigator.clipboard.writeText\(url\)/);
 assert.match(editor,/image.naturalWidth < 200/);
 assert.match(editor,/filePath: reuseImageUrl/);
 assert.match(editor,/addSingleFile\(\{ data: \{ \.\.\.data, contentId: content.id \}/);
});
