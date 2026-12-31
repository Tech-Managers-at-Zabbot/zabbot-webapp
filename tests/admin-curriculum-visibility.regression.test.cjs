const test=require("node:test");
const assert=require("node:assert/strict");
const fs=require("node:fs"), path=require("node:path"),ts=require("typescript");
const root=path.resolve(__dirname,"..");
function load(file,stubs,extra=""){
  const filename=path.join(root,file);
  const r=ts.transpileModule(fs.readFileSync(filename,"utf8")+extra,{fileName:filename,compilerOptions:{target:ts.ScriptTarget.ES2020,module:ts.ModuleKind.CommonJS,jsx:ts.JsxEmit.ReactJSX,esModuleInterop:true},reportDiagnostics:true});
  assert.deepEqual(r.diagnostics.filter(d=>d.category===ts.DiagnosticCategory.Error),[]);
  const module={exports:{}};new Function("require","module","exports",r.outputText)(name=>{if(Object.hasOwn(stubs,name))return stubs[name];throw Error("Unexpected "+name);},module,module.exports);return module.exports;
}
let response,request,putBody;
const api=load("services/generalApi/lessons/api.ts",{"../../axiosInstance":{get:async url=>{request=url;return response;},put:async (url,body)=>{request=url;putBody=body;return {data:{ok:true}};}}});
let query,invalidated=[];
const hooks=load("services/generalApi/lessons/mutation.ts",{"@tanstack/react-query":{useQuery:o=>(query=o),useMutation:o=>o,useQueryClient:()=>({invalidateQueries:o=>invalidated.push(o.queryKey)})},"./api":api});
test("admin API calls distinct path and genuine empty response is accepted",async()=>{response={data:{data:{contents:[]}}};assert.deepEqual(await api.getAdminLessonWithContents("id"),response.data);assert.equal(request,"/lessons/lessons/admin/lesson-with-contents/id");});
test("malformed success responses fail instead of becoming empty",async()=>{for(const r of [{data:{}},{data:{data:{contents:null}}},{data:{data:{contents:{}}}}]){response=r;await assert.rejects(api.getAdminLessonWithContents("id"),/Invalid administrator/);}});
test("Admin and learner query cache keys differ; collapsed accordion does not fetch",()=>{hooks.useGetAdminLessonWithContents(undefined);assert.equal(query.enabled,false);hooks.useGetAdminLessonWithContents("id");assert.deepEqual(query.queryKey,["getAdminLessonWithContents","id"]);assert.equal(query.enabled,true);hooks.useGetLessonWithContents("id");assert.deepEqual(query.queryKey,["getLessonWithContents","id"]);});
test("each existing mutation refreshes new administrator cache",async()=>{for(const n of ["useUpdateLessonById","useCreateContent","useUpdateContentById","useDeleteContentById","useAddContentFile","useDeleteContentFile"]){invalidated=[];await hooks[n]().onSuccess(null,{lessonId:"id"});assert.ok(invalidated.some(k=>k[0]==="getAdminLessonWithContents"&&k[1]==="id"),n);assert.ok(invalidated.some(k=>k[0]==="getLessonWithContents"&&k[1]==="id"),n);}invalidated=[];await hooks.useAddSingleContentFile().onSuccess(null,{data:{contentId:"id"}});assert.ok(invalidated.some(k=>k[0]==="getAdminLessonWithContents"));});
let state, queried, retries=0, slots=[], cursor=0, saved=[];
const element=(type,props)=>({type,props});
const noop=()=>null;
const admin=load("components/admin/courses/LessonsTab.tsx",{
  "react":{useState:initial=>{const i=cursor++;if(!(i in slots))slots[i]=initial;return [slots[i],v=>{slots[i]=typeof v==="function"?v(slots[i]):v;}];}},"react/jsx-runtime":{jsx:element,jsxs:element},
  "lucide-react":{Plus:noop,Edit:noop,Trash2:noop,ChevronDown:noop,ChevronRight:noop,GripVertical:noop,ArrowUp:noop,ArrowDown:noop},
  "@/components/skeletonLoaders/DashboardSkeletons":{DashboardMetricCardSkeleton:noop},
  "@/components/admin/vocabulary/FoundationLinksEditor":noop,
  "./EditLessonForm":{EditLessonForm:noop},"./EditContentForm":{EditContentForm:noop},"./AddContentForm":{AddContentForm:noop},
  "@/types/enums":{ContentSourceType:{EDEDUN:"ededun"}},"next-alert":{useAlert:()=>({})},
  "@/services/generalApi/lessons/mutation":{useGetAdminLessonWithContents:id=>{queried=id;return state;},useReorderLessonContents:()=>({mutateAsync:async v=>{saved.push(v);}})}
},"\nexport { LessonAccordionItem };");
function tree(s,expanded=true,persist=false,lessonOverride={}){cursor=0;if(!persist)slots=[];state={data:undefined,isLoading:false,isError:false,isSuccess:false,isFetching:false,refetch:()=>{retries++;},...s};return admin.LessonAccordionItem({lesson:{id:"id",title:"Alphabet",orderNumber:9,isActive:false,...lessonOverride},isExpanded:expanded,onToggleExpand:noop,onEdit:noop,onDelete:noop,onEditContent:noop,onDeleteContent:noop,onAddContent:noop});}
function nodes(x){if(x==null||typeof x==="boolean")return [];if(Array.isArray(x))return x.flatMap(nodes);if(typeof x==="string"||typeof x==="number")return [x];return [x,...nodes(x.props?.children)];}
const words=x=>nodes(x).filter(x=>typeof x==="string"||typeof x==="number").join(" ");
test("error state is not an empty state and retry invokes refetch",()=>{const t=tree({isError:true});assert.match(words(t),/Unable to load content items/);assert.doesNotMatch(words(t),/No content items added yet/);const btn=nodes(t).find(x=>x.type==="button"&&x.props.children==="Retry");assert.ok(btn);btn.props.onClick();assert.equal(retries,1);});
test("success empty is distinct from loading and error",()=>{assert.match(words(tree({isSuccess:true,data:{data:{contents:[]}}})),/No content items added yet/);assert.match(words(tree({isLoading:true})),/Loading content/);assert.doesNotMatch(words(tree({isLoading:true})),/No content items added yet/);});
test("all 35 missing-media drafts display in an inactive lesson",()=>{const contents=Array.from({length:35},(_,i)=>({id:String(i),customText:"Draft-"+i,files:[],sourceType:"new"}));const t=tree({isSuccess:true,data:{data:{contents}}});assert.match(words(t),/Content Items : 35|Content Items: 35/);assert.match(words(t),/Draft-0/);assert.match(words(t),/Draft-34/);assert.equal(queried,"id");tree({},false);assert.equal(queried,undefined);});

test("plain text previews preserve Yorùbá diacritics and existing records",()=>{
  const item={id:"bite",customText:"How are you? – Báwo ni?",files:[{},{}],sourceType:"new"};
  const before=JSON.stringify(item);
  const result=tree({isSuccess:true,data:{data:{contents:[item]}}});
  assert.match(words(result),/How are you\? – Báwo ni\?/);
  assert.match(words(result),/2\s+media file\(s\)/);
  assert.match(words(result),/Edit/);
  assert.match(words(result),/Delete/);
  assert.equal(JSON.stringify(item),before);
});
test("legacy rich text uses an inert template and renders only extracted text",()=>{
  const raw='<span color-m="#000000" style="font-family: Calibri;">Thank you – </span><span>Ẹ ṣé</span><br><p>Respect &amp; care</p><script>not visible</script>';
  const textNode=text=>({nodeType:3,nodeName:"#text",textContent:text,childNodes:[]});
  const elementNode=(nodeName,...childNodes)=>({nodeType:1,nodeName,childNodes});
  const fixture=elementNode("#document-fragment",
    elementNode("SPAN",textNode("Thank you – ")),
    elementNode("SPAN",textNode("Ẹ ṣé")),
    elementNode("BR"),
    elementNode("P",textNode("Respect & care")),
    elementNode("SCRIPT",textNode("not visible")));
  let assigned;
  const prior=global.document;
  global.document={createElement(tag){
    assert.equal(tag,"template");
    return {set innerHTML(value){assigned=value;},content:fixture};
  }};
  try{
    const item={id:"legacy",customText:raw,files:[{}],sourceType:"new"};
    const result=tree({isSuccess:true,data:{data:{contents:[item]}}});
    assert.equal(assigned,raw);
    assert.match(words(result),/Thank you – Ẹ ṣé Respect & care/);
    assert.doesNotMatch(words(result),/color-m|font-family|<span|not visible/);
    assert.ok(nodes(result).every(n=>!n?.props?.dangerouslySetInnerHTML));
    assert.equal(item.customText,raw);
  } finally { if(prior===undefined)delete global.document;else global.document=prior; }
});
test("grammar title fallback and server-safe handling of HTML",()=>{
  const contents=[{id:"rule",isGrammarRule:true,grammarTitle:"Greetings and respect"},{id:"legacy",customText:"<span>Legacy</span>"}];
  const result=tree({isSuccess:true,data:{data:{contents}}});
  assert.match(words(result),/Greetings and respect/);
  assert.doesNotMatch(words(result),/<span>/);
});

test("reorder stays local until Save Order, then submits original and new ID sequences",async()=>{
  saved=[];const contents=[{id:"morning",customText:"Morning",files:[]},{id:"late",customText:"Late evening",files:[]},{id:"evening",customText:"Evening",files:[]}];
  const input={isSuccess:true,data:{data:{contents}}};
  const button=(t,label)=>nodes(t).find(x=>x.type==="button"&&(x.props.children===label||x.props["aria-label"]===label));
  let t=tree(input);button(t,"Reorder").props.onClick();
  t=tree(input,true,true);button(t,"Move item 3 up").props.onClick();
  t=tree(input,true,true);assert.equal(saved.length,0);assert.ok(words(t).indexOf("Evening")<words(t).indexOf("Late evening"));
  await button(t,"Save Order").props.onClick();await new Promise(resolve=>setImmediate(resolve));
  assert.deepEqual(saved,[{lessonId:"id",expectedOrder:["morning","late","evening"],orderedIds:["morning","evening","late"]}]);
  assert.deepEqual(contents.map(c=>c.id),["morning","late","evening"]);
});
test("reorder endpoint and two cache invalidations",async()=>{
  await api.reorderLessonContents("id",["a","b"],["b","a"]);
  assert.equal(request,"/lessons/lessons/admin/content-order/id");assert.deepEqual(putBody,{expectedOrder:["a","b"],orderedIds:["b","a"]});
  invalidated=[];await hooks.useReorderLessonContents().onSuccess(null,{lessonId:"id"});assert.deepEqual(invalidated,[["getAdminLessonWithContents","id"],["getLessonWithContents","id"]]);
});
test("learner resumes same content ID after reorder; deleted content resets safely",()=>{
  const {restoreLessonPosition}=load("lib/lessons/learnerProgressStorage.ts",{});
  const raw=JSON.stringify({contentIndex:1,quizIndex:-1,step:"content",contentId:"b"});
  assert.deepEqual(restoreLessonPosition(raw,3,1,["b","a","c"]),{contentIndex:0,quizIndex:-1,step:"content"});
  assert.equal(restoreLessonPosition(raw,3,1,["x","a","c"]).step,"intro");
});


test("saved lesson activation status is visible even when collapsed, and is informational only",()=>{
  for (const [value,label,style] of [[true,"ACTIVE","bg-green-100"],[false,"INACTIVE","bg-gray-200"],[undefined,"STATUS UNKNOWN","bg-amber-100"]]){
    const t=tree({},false,false,{isActive:value});
    const badge=nodes(t).find(n=>n?.props?.["aria-label"]==="Lesson status: "+label);
    assert.ok(badge,label);
    assert.equal(badge.type,"span");
    assert.equal(badge.props.children,label);
    assert.ok(badge.props.className.includes(style));
    assert.equal(badge.props.onClick,undefined);
    assert.equal(badge.props.tabIndex,undefined);
    assert.equal(queried,undefined);
    assert.match(words(t),/Edit/);
    assert.match(words(t),/Delete/);
  }
});
test("lesson status updates from changed server props without expanding or mutating the lesson",()=>{
  const lesson={isActive:false};
  assert.match(words(tree({},false,false,lesson)),/INACTIVE/);
  assert.equal(lesson.isActive,false);
  lesson.isActive=true;
  const updated=tree({},false,true,lesson);
  assert.match(words(updated),/\bACTIVE\b/);
  assert.doesNotMatch(words(updated),/INACTIVE/);
  assert.equal(queried,undefined);
});
