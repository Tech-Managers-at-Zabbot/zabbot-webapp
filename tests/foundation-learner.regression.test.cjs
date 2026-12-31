const test=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path"),ts=require("typescript");
const root=path.resolve(__dirname,".."),read=f=>fs.readFileSync(path.join(root,f),"utf8");
function load(file,stubs={}){const r=ts.transpileModule(read(file),{compilerOptions:{target:ts.ScriptTarget.ES2020,module:ts.ModuleKind.CommonJS,esModuleInterop:true,jsx:ts.JsxEmit.ReactJSX},reportDiagnostics:true});assert.deepEqual(r.diagnostics.filter(d=>d.category===ts.DiagnosticCategory.Error),[]);const m={exports:{}};new Function("require","module","exports",r.outputText)(name=>{if(Object.hasOwn(stubs,name))return stubs[name];throw Error("Unexpected "+name);},m,m.exports);return m.exports;}
const tones=load("lib/lessons/yorubaPronunciation.ts"),lib=load("lib/lessons/foundationVocabulary.ts",{"./yorubaPronunciation":tones});
const audio={id:"a",kind:"audio",voice:"female",url:"https://res.cloudinary.com/dgotesgcy/video/upload/v1/ile.mp3"};
const word={id:"w",yorubaText:"Ilé",englishGloss:"House",tones:["Re","Mi"],displayOrder:1,phoneticGuide:"ee-leh",media:[audio]};
const page=read("app/lesson/[courseId]/[lessonId]/learn-intro/page.tsx"),ui=read("components/lessons/FoundationVocabulary.tsx");
test("accept one validated recording, both validated voices, optional image, sort by assignment",()=>{const word2={...word,id:"w2",displayOrder:2,media:[audio,{...audio,id:"m",voice:"male",url:audio.url+"2"}]};assert.deepEqual(lib.parseFoundationResponse({lessonId:"step",words:[word2,word]},"step"),[word,word2]);assert.deepEqual(lib.parseFoundationResponse({lessonId:"step",words:[]},"step"),[]);});
test("reject wrong Step, malformed media, missing audio, duplicate positions/IDs and invalid tones",()=>{for(const value of [{lessonId:"wrong",words:[word]},{lessonId:"step",words:[{...word,media:[]}]},{lessonId:"step",words:[{...word,media:[{...audio,url:"https://evil.example/a.mp3"}]}]},{lessonId:"step",words:[word,word]},{lessonId:"step",words:[{...word,tones:["Mi","Bad"]}]}])assert.throws(()=>lib.parseFoundationResponse(value,"step"));});
test("only align approved tones when consistent with spelling; preserve diacritics",()=>{const p=lib.alignedFoundationTones(word);assert.equal(p.words.flat().map(l=>l.text).join(""),"Ilé");assert.equal(p.words.flat().filter(l=>l.tone).map(l=>l.tone).join(" "),"Re Mi");assert.equal(lib.alignedFoundationTones({...word,tones:["Mi","Re"]}),null);const p2=lib.alignedFoundationTones({...word,yorubaText:"Ọmọ",tones:["Re","Re"]});assert.equal(p2.words.flat().map(l=>l.text).join(""),"Ọmọ");});
test("API GET uses exact lesson ID and abort signal, no writes",async()=>{let request;const api=load("services/generalApi/lessons/foundationLearner.ts",{"../../axiosInstance":{get:async(url,options)=>{request={url,options};return{data:{data:{lessonId:"step",words:[word]}}};}},"@/lib/lessons/foundationVocabulary":lib});const signal=new AbortController().signal;assert.deepEqual(await api.getLearnerFoundationVocabulary("step",signal),[word]);assert.deepEqual(request,{url:"/lessons/lessons/step/foundation-vocabulary",options:{signal}});});
test("query keys isolate identity, Step and entitlement; UI hides unapproved/stale data and revalidates",()=>{assert.notDeepEqual(lib.foundationQueryKey("a","s","granted"),lib.foundationQueryKey("b","s","granted"));assert.notDeepEqual(lib.foundationQueryKey("a","s","granted"),lib.foundationQueryKey("a","other","granted"));assert.notDeepEqual(lib.foundationQueryKey("a","s","granted"),lib.foundationQueryKey("a","s","denied"));assert.match(ui,/gcTime:0/);assert.match(ui,/query\.isSuccess&&!query\.isFetching/);assert.match(ui,/if\(!open&&!words\?\.length\)return null/);assert.match(ui,/refetchOnWindowFocus:"always"/);assert.match(ui,/refetchInterval:open\?30000:false/);});
test("optional intro component leaves existing Start Now unchanged and never writes progress/points",()=>{assert.match(page,/<FoundationVocabulary key=\{lesson.id\} lessonId=\{lesson.id\}/);assert.match(page,/Start Now/);assert.match(page,/router.push\(`\/lesson\/\$\{lesson\?\.courseId\}\/\$\{lesson\?\.id\}`\)/);assert.match(ui,/Skip practice/);assert.match(ui,/Finish practice/);assert.match(ui,/Back to Step/);assert.doesNotMatch(ui,/useLessonContext|useMutation|localStorage|sessionStorage|awardPoints|completeGoal|autoPlay/i);assert.match(ui,/<audio key=.*preload="none"/);assert.match(ui,/element\?\.pause\(\)/);assert.match(ui,/audioRef\.current\?\.pause\(\)/);});
test("rendered optional tile is absent for no eligible words/denied learner, and never renders cached media during refetch",()=>{
 let user={id:"u",role:"user"},state="granted",slots=[],cursor=0,queryValue={isSuccess:true,isFetching:false,data:[]},refetches=0;
 const element=(type,props)=>({type,props});
 const react={useState:initial=>{const i=cursor++;if(!(i in slots))slots[i]=initial;return[slots[i],v=>slots[i]=typeof v==="function"?v(slots[i]):v];},useEffect:()=>{},useId:()=>"heading",useRef:()=>({current:null})};
 const Component=load("components/lessons/FoundationVocabulary.tsx",{"react":react,"react/jsx-runtime":{jsx:element,jsxs:element},"@tanstack/react-query":{useQuery:()=>({...queryValue,refetch:()=>{refetches++;}})},"@/contexts/UserContext":{useUser:()=>({userDetails:user})},"@/lib/subscription-gating/useSubscriptionEntitlement":{useSubscriptionEntitlement:()=>({state,entitlement:null})},"@/lib/subscription-gating/freePreview":{isFreePreviewLesson:id=>id==="free"},"@/lib/lessons/foundationVocabulary":lib,"@/services/generalApi/lessons/foundationLearner":{getLearnerFoundationVocabulary:()=>{throw Error("No network");}}}).default;
 const tree=()=>{cursor=0;const wrapper=Component({lessonId:"premium"});return wrapper?wrapper.type(wrapper.props):null;};
 const nodes=x=>x==null||typeof x==="boolean"?[]:Array.isArray(x)?x.flatMap(nodes):typeof x==="string"||typeof x==="number"?[x]:[x,...nodes(x.props?.children)];
 assert.equal(tree(),null);
 state="denied";queryValue={isSuccess:true,isFetching:false,data:[word]};assert.equal(tree(),null);
 state="granted";let view=tree();const explore=nodes(view).find(n=>n?.type==="button"&&String(n.props.children).includes("Explore"));
 assert.ok(explore);explore.props.onClick();assert.equal(refetches,1);
 queryValue={isSuccess:true,isFetching:true,data:[word]};view=tree();assert.ok(nodes(view).includes("Checking Foundation Vocabulary…"));assert.ok(!nodes(view).some(n=>n?.type?.name==="WordCard"));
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
 assert.match(breakdownUi,/query.isSuccess&&!query.isFetching/);assert.match(breakdownUi,/gcTime:0/);assert.match(breakdownUi,/aria-expanded=\{open\}/);assert.match(breakdownUi,/preload="none"/);assert.match(breakdownUi,/audio\?\.pause\(\)/);
 assert.doesNotMatch(breakdownUi,/useLessonContext|useMutation|localStorage|sessionStorage|awardPoints|completeGoal|autoPlay/i);
});
test("breakdown dropdown only renders eligible words, opens on demand, hides stale/audio on collapse and denial",()=>{
 let user={id:"u",role:"user"},state="granted",slots=[],cursor=0,queryValue={isSuccess:true,isFetching:false,data:[]},refetches=0;
 const element=(type,props)=>({type,props});
 const react={useState:initial=>{const i=cursor++;if(!(i in slots))slots[i]=initial;return[slots[i],v=>slots[i]=typeof v==="function"?v(slots[i]):v];},useEffect:()=>{},useId:()=>"panel",useRef:()=>({current:null})};
 const Component=load("components/lessons/UnderstandWords.tsx",{"react":react,"react/jsx-runtime":{jsx:element,jsxs:element},"@tanstack/react-query":{useQuery:()=>({...queryValue,refetch:()=>{refetches++;}})},"@/contexts/UserContext":{useUser:()=>({userDetails:user})},"@/lib/subscription-gating/useSubscriptionEntitlement":{useSubscriptionEntitlement:()=>({state,entitlement:null})},"@/lib/subscription-gating/freePreview":{isFreePreviewLesson:id=>id==="free"},"@/lib/lessons/foundationVocabulary":lib,"@/services/generalApi/lessons/foundationLearner":{getLearnerBiteBreakdown:()=>{throw Error("No network");}}}).default;
 const tree=()=>{cursor=0;const wrapper=Component({lessonId:"premium",contentId:"bite"});return wrapper?wrapper.type(wrapper.props):null;};
 const nodes=x=>x==null||typeof x==="boolean"?[]:Array.isArray(x)?x.flatMap(nodes):typeof x==="string"||typeof x==="number"?[x]:[x,...nodes(x.props?.children)];
 assert.equal(tree(),null);state="denied";queryValue={isSuccess:true,isFetching:false,data:[breakdownWord]};assert.equal(tree(),null);
 state="granted";let view=tree();let toggle=nodes(view).find(n=>n?.type==="button"&&n.props["aria-expanded"]===false);assert.ok(toggle);
 assert.ok(!nodes(view).some(n=>n?.type?.name==="BreakdownRow"));toggle.props.onClick();assert.equal(refetches,1);
 queryValue={isSuccess:true,isFetching:true,data:[breakdownWord]};view=tree();assert.ok(nodes(view).includes("Checking word breakdown…"));assert.ok(!nodes(view).some(n=>n?.type?.name==="BreakdownRow"));
 queryValue={isSuccess:true,isFetching:false,data:[breakdownWord]};view=tree();assert.ok(nodes(view).some(n=>n?.type?.name==="BreakdownRow"));
 toggle=nodes(view).find(n=>n?.type==="button"&&n.props["aria-expanded"]===true);toggle.props.onClick();assert.ok(!nodes(tree()).some(n=>n?.type?.name==="BreakdownRow"));
 user={id:"",role:"user"};assert.equal(tree(),null);
});

test("breakdown audio pauses audible Bite media and other breakdown recordings without stopping muted animation",()=>{
 const make=(breakdown=false,muted=false)=>({paused:false,muted,hasAttribute:()=>breakdown,pause(){this.paused=true;}});
 const main=make(),dialogue=make(),motion=make(false,true),a=make(true),b=make(true);
 lib.coordinateBiteBreakdownPlayback(a,[main,dialogue,motion,a,b]);
 assert.equal(main.paused,true);assert.equal(dialogue.paused,true);assert.equal(b.paused,true);assert.equal(a.paused,false);assert.equal(motion.paused,false);
 main.paused=false;lib.coordinateBiteBreakdownPlayback(main,[main,a,motion]);assert.equal(a.paused,true);assert.equal(motion.paused,false);
 assert.match(breakdownUi,/Show phonetic pronunciation/);
 assert.match(normal,/onPlayCapture/);
 const renderer=read("components/lessons/MediaRendererComponent.tsx");assert.match(renderer,/audio.addEventListener\('pause', handleAudioEnd\)/);
});
