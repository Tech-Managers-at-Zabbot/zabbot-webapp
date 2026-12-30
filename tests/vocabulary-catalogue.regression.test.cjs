const test=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path"),ts=require("typescript");
const root=path.resolve(__dirname,"..");
function load(file,stubs={}){
 const r=ts.transpileModule(fs.readFileSync(path.join(root,file),"utf8"),{compilerOptions:{target:ts.ScriptTarget.ES2017,module:ts.ModuleKind.CommonJS,jsx:ts.JsxEmit.ReactJSX,esModuleInterop:true},reportDiagnostics:true});assert.equal(r.diagnostics.filter(x=>x.category===ts.DiagnosticCategory.Error).length,0);const module={exports:{}};new Function("require","module","exports",r.outputText)(name=>{if(Object.hasOwn(stubs,name))return stubs[name];throw Error(name);},module,module.exports);return module.exports;
}
const lib=load("lib/lessons/vocabularyCatalogue.ts");
const make=(id,text,other={})=>({id,languageId:"yo",journeyId:"j1",journeyTitle:"Introduction to Yorùbá",journeyActive:true,stepId:"s1",stepTitle:"Say Hello",stepNumber:1,stepActive:true,customText:text,phrases:[],...other});
const rows=[make("1","Welcome – Ẹ káàbọ̀"),make("2","Ẹ káàbọ̀ — Welcome!",{stepId:"s2",stepTitle:"Show You Care",stepNumber:2,stepActive:false}),make("3","Thank you – Ẹ ṣé"),make("4","Thank you - Ẹ ṣé",{journeyId:"j2",journeyTitle:"Culture",stepId:"s3",stepTitle:"Respect",stepActive:false}),make("5","Ẹsẹ̀"),make("6","Ẹsẹ́"),make("7",null,{journeyId:null,journeyTitle:null,journeyActive:null,stepId:null,stepTitle:null,stepNumber:null,stepActive:null,phrases:[{english:"Good morning",yoruba:"Ẹ káàárọ̀"}]})];
const cat=lib.buildVocabularyCatalogue(rows);
test("cross-Step and reversed-pair repeats are informational and retain separate records",()=>{
 assert.equal(cat.length,rows.length);assert.equal(cat[0].wording,"Welcome – Ẹ káàbọ̀");assert.equal(cat[1].wording,"Ẹ káàbọ̀ — Welcome!");
 assert.deepEqual(cat[0].repeats.map(x=>x.count),[2,2]);assert.equal(cat[2].repeats[0].count,2);assert.equal(cat[4].repeats.length,0);assert.equal(cat[5].repeats.length,0);
 assert.equal(rows[0].customText,"Welcome – Ẹ káàbọ̀");
});
test("accent insensitive English and Yorùbá search, plus Journey and Step",()=>{
 const f=lib.emptyVocabularyFilters;
 assert.deepEqual(lib.filterVocabulary(cat,{...f,search:"e kaabo"}).map(x=>x.id),["1","2"]);
 assert.deepEqual(lib.filterVocabulary(cat,{...f,search:"THANK YOU"}).map(x=>x.id),["3","4"]);
 assert.deepEqual(lib.filterVocabulary(cat,{...f,search:"show you care"}).map(x=>x.id),["2"]);
 assert.equal(lib.filterVocabulary(cat,{...f,search:"notfound"}).length,0);
});
test("filters combine and duplicate count remains catalogue-wide when filtered",()=>{
 const f=lib.emptyVocabularyFilters; const hit=lib.filterVocabulary(cat,{...f,journey:"j1",step:"s2",status:"inactive",repeated:true});
 assert.deepEqual(hit.map(x=>x.id),["2"]);assert.equal(hit[0].repeats[0].count,2);
 assert.deepEqual(lib.filterVocabulary(cat,{...f,status:"unassigned"}).map(x=>x.id),["7"]);
 assert.equal(cat[6].wording,"Good morning – Ẹ káàárọ̀");
});
test("case, normalization and punctuation match but diacritics and language matter",()=>{
 const data=lib.buildVocabularyCatalogue([make("a","Ẹ káàbọ̀"),make("b","Ẹ káàbọ̀".normalize("NFD")+"!"),make("c","E kaabo"),make("d","Ẹ káàbọ̀",{languageId:"other"})]);
 assert.equal(data[0].repeats[0].count,2);assert.equal(data[2].repeats.length,0);assert.equal(data[3].repeats.length,0);
});
test("legacy pair separators and parenthetical glosses match; repeated side in same record is counted once",()=>{
 const data=lib.buildVocabularyCatalogue([make("a","Dúdú (black)"),make("b","Dúdú-Black"),make("c","Black – Black")]);
 assert.equal(data[0].repeats.find(x=>x.phrase==="black").count,3);
 assert.equal(data[2].repeats[0].count,3);
});
test("HTML is read using an inert template and script text is ignored",()=>{
 const t=text=>({nodeType:3,nodeName:"#text",textContent:text,childNodes:[]});
 const e=(nodeName,...childNodes)=>({nodeType:1,nodeName,childNodes});
 const old=global.document;let markup;
 global.document={createElement(tag){assert.equal(tag,"template");return {set innerHTML(v){markup=v},content:e("#document-fragment",e("SPAN",t("Thank you – ")),e("SPAN",t("Ẹ ṣé")),e("SCRIPT",t("bad")))};}};
 try {assert.equal(lib.vocabularyPlainText("<span>fake</span><script>bad</script>"),"Thank you – Ẹ ṣé");assert.match(markup,/script/);}finally{if(old===undefined)delete global.document;else global.document=old;}
});
test("CSV preserves Unicode, exports filtered records and protects spreadsheet formulas",()=>{
 const csv=lib.vocabularyCsv(lib.buildVocabularyCatalogue([make("x",'=SUM(1,2) – Ẹ ṣé',{journeyTitle:'A "quoted" Journey'})]));
 assert.ok(csv.startsWith("\uFEFF"));assert.match(csv,/A ""quoted"" Journey/);assert.match(csv,/"'=SUM\(1,2\) – Ẹ ṣé"/);
 assert.equal(csv.split("\r\n").length,2);
 assert.doesNotMatch(lib.vocabularyCsv(cat.slice(0,1)),/Show You Care/);
});
test("API explicitly calls admin route and rejects malformed payload",async()=>{
 let response={data:{data:rows}},request,opts;
 const api=load("services/generalApi/lessons/vocabulary.ts",{"../../axiosInstance":{get:async(u,o)=>{request=u;opts=o;return response;}},"@/lib/lessons/vocabularyCatalogue":lib});
 const signal=new AbortController().signal;assert.deepEqual(await api.getAdminVocabularyCatalogue(signal),rows);assert.equal(request,"/lessons/lessons/admin/vocabulary-catalogue");assert.equal(opts.signal,signal);
 response={data:{data:[{id:"broken"}]}};await assert.rejects(api.getAdminVocabularyCatalogue(),/Invalid administrator/);
});
test("catalogue provides loading, failure, empty, mobile, pagination and filtered export; navigation remains ADMIN-only",()=>{
 const page=fs.readFileSync(path.join(root,"app/admin/vocabulary/page.tsx"),"utf8");
 const layout=fs.readFileSync(path.join(root,"app/admin/layout.tsx"),"utf8");
 const admin=fs.readFileSync(path.join(root,"app/admin/page.tsx"),"utf8");
 assert.match(page,/Loading vocabulary/);assert.match(page,/Unable to load the vocabulary catalogue/);assert.match(page,/No matching vocabulary/);
 assert.match(page,/PAGE_SIZE = 25/);assert.match(page,/vocabularyCsv\(filtered\)/);assert.match(page,/md:hidden/);assert.doesNotMatch(page,/dangerouslySetInnerHTML/);
 assert.match(layout,/AuthGuard isAdmin=\{true\}/);assert.match(admin,/router\.push\("\/admin\/vocabulary"\)/);
});
