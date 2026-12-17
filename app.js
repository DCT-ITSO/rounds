const app=document.querySelector("#app");
const DAYS=["Sun","Mon","Tue","Wed","Thu","Fri","Sat"];
const DAY_MAP={sun:0,sunday:0,mon:1,monday:1,tue:2,tues:2,tuesday:2,wed:3,wednesday:3,thu:4,thur:4,thurs:4,thursday:4,fri:5,friday:5,sat:6,saturday:6};
const listDefaults={rounds:{search:"",building:"all",status:"all",sort:"time_asc"},schedules:{search:"",building:"all",state:"all",sort:"time_asc"},rooms:{search:"",building:"all",floor:"all",sort:"building_asc"},team:{search:"",sort:"name_asc"},history:{search:"",state:"all",sort:"newest"},activity:{search:"",sort:"newest"}};
const s={user:null,data:null,page:"overview",activityView:"team",timetable:{buildingId:"",roomId:""},issuePage:null,loadedDate:null,menu:false,notice:false,more:false,live:false,alertStatusSignature:null,refreshPending:false,importRows:[],collapsedBuildings:new Set(),schedulePlanner:{buildingId:"",roomId:"",roomQuery:"",activeDay:1,drafts:[]},lists:Object.fromEntries(Object.entries(listDefaults).map(([key,value])=>[key,{...value}])),archiveView:{rooms:"active",schedules:"active",team:"active"}};
const $=q=>document.querySelector(q), $$=q=>[...document.querySelectorAll(q)];
const esc=v=>String(v==null?"":v).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const textCompare=(a,b)=>String(a||"").localeCompare(String(b||""),undefined,{numeric:true,sensitivity:"base"});
function sortList(items,sorters,sort){let key=sort,dir=1;if(sort==="newest"){key="date";dir=-1}else if(sort==="oldest"){key="date"}else if(sort.endsWith("_desc")){key=sort.slice(0,-5);dir=-1}else if(sort.endsWith("_asc"))key=sort.slice(0,-4);return items.slice().sort(sorters[key]?(a,b)=>dir*sorters[key](a,b):()=>0)}
function listControls(id,placeholder,sortOptions,filters){let state=s.lists[id],filterHtml=(filters||[]).map(f=>'<select class="filter-select" data-list-control="'+id+'" data-key="'+f.key+'" aria-label="'+esc(f.label)+'">'+f.options.map(o=>'<option value="'+esc(o[0])+'" '+(state[f.key]===o[0]?"selected":"")+'>'+esc(o[1])+'</option>').join("")+"</select>").join(""),sortHtml=sortOptions.map(o=>'<option value="'+o[0]+'" '+(state.sort===o[0]?"selected":"")+'>'+esc(o[1])+'</option>').join(""),changed=JSON.stringify(state)!==JSON.stringify(listDefaults[id]);return '<div class="filter-row list-controls"><input class="filter-select list-search" type="search" data-list-control="'+id+'" data-key="search" aria-label="'+esc(placeholder)+'" placeholder="'+esc(placeholder)+'" value="'+esc(state.search)+'">'+filterHtml+'<span class="filter-spacer"></span><label class="sort-control"><span>Sort</span><select class="filter-select" data-list-control="'+id+'" data-key="sort" aria-label="Sort list">'+sortHtml+'</select></label>'+(changed?'<button class="button small subtle" type="button" data-action="list-reset" data-list="'+id+'">Reset</button>':"")+"</div>"}
function updateListControl(e){let control=e.target.closest("[data-list-control]");if(!control)return;let list=control.dataset.listControl,state=s.lists[list];if(!state)return;state[control.dataset.key]=control.value;let search=control.dataset.key==="search",position=search?control.selectionStart:null,key=control.dataset.key;render();let next=app.querySelector('[data-list-control="'+list+'"][data-key="'+key+'"]');if(next){next.focus();if(search&&position!==null)next.setSelectionRange(position,position)}}
const initials=n=>String(n||"User").split(/\s+/).slice(0,2).map(x=>x[0].toUpperCase()).join("");
const today=()=>new Intl.DateTimeFormat("en-CA",{timeZone:"Asia/Manila",year:"numeric",month:"2-digit",day:"2-digit"}).format(new Date());
const dateLabel=()=>new Intl.DateTimeFormat("en-PH",{timeZone:"Asia/Manila",weekday:"long",month:"short",day:"numeric",year:"numeric"}).format(new Date(today()+"T12:00:00+08:00"));
const fmtTime=t=>{if(!t)return"—";let x=t.split(":").map(Number);return (x[0]%12||12)+":"+String(x[1]).padStart(2,"0")+" "+(x[0]>=12?"PM":"AM")};
const P={grid:'<rect x="3" y="3" width="7" height="7" rx="1.4"/><rect x="14" y="3" width="7" height="7" rx="1.4"/><rect x="3" y="14" width="7" height="7" rx="1.4"/><rect x="14" y="14" width="7" height="7" rx="1.4"/>',rounds:'<path d="M4 6.5 6.5 9 11 4.5"/><path d="M13 6h7M4 17l2.5 2.5L11 15"/><path d="M13 17h7"/>',calendar:'<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 10h18"/>',building:'<path d="M3 21h18M5 21V5l7-2 7 2v16M9 8h1M14 8h1M9 12h1M14 12h1M9 16h1M14 16h1"/>',users:'<path d="M16 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="10" cy="7" r="4"/><path d="M20 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"/>',activity:'<path d="M3 12h4l3-8 4 16 3-8h4"/>',bell:'<path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9"/><path d="M10 21h4"/>',plus:'<path d="M12 5v14M5 12h14"/>',clock:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',check:'<path d="m5 12 4 4L19 6"/>',alert:'<path d="m10.3 3.9-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.7-3.1l-8-14a2 2 0 0 0-3.4 0Z"/><path d="M12 9v4M12 17h.01"/>',monitor:'<rect x="3" y="4" width="18" height="13" rx="2"/><path d="M8 21h8M12 17v4"/>',upload:'<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="m17 8-5-5-5 5M12 3v12"/>',down:'<path d="m7 10 5 5 5-5"/>',close:'<path d="m18 6-12 12M6 6l12 12"/>',logout:'<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><path d="m16 17 5-5-5-5M21 12H9"/>',shield:'<path d="M12 22s8-4 8-11V5l-8-3-8 3v6c0 7 8 11 8 11"/><path d="m9 12 2 2 4-4"/>',download:'<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="m7 10 5 5 5-5M12 15V3"/>'};
P.more='<circle cx="5" cy="12" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/>';
P.edit='<path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L8 18l-4 1 1-4Z"/>';P.pause='<rect x="6" y="4" width="4" height="16" rx="1"/><rect x="14" y="4" width="4" height="16" rx="1"/>';P.play='<path d="m7 4 14 8-14 8z"/>';
P.sun='<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.42 1.42m11.3 11.3 1.42 1.42M2 12h2m16 0h2M4.93 19.07l1.42-1.42m11.3-11.3 1.42-1.42"/>';P.moon='<path d="M20.2 15.6A8.5 8.5 0 0 1 8.4 3.8 8.5 8.5 0 1 0 20.2 15.6Z"/>';P.archive='<path d="M3 4h18v5H3z"/><path d="M5 9v11h14V9M10 13h4"/>';P.restore='<path d="M3 12a9 9 0 1 0 2.64-6.36"/><path d="M3 4v5h5"/>';P.trash='<path d="M3 6h18M8 6V4h8v2m3 0-1 14H6L5 6m4 4v6m6-6v6"/>';const ico=(n,size)=>'<svg width="'+(size||16)+'" height="'+(size||16)+'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+(P[n]||P.grid)+'</svg>';
function themeToggleButton(){let dark=document.documentElement.dataset.theme==="dark",label=dark?"Switch to light theme":"Switch to dark theme";return '<button class="icon-button theme-toggle" type="button" data-action="theme" aria-label="'+label+'" title="'+label+'" aria-pressed="'+dark+'">'+ico(dark?"sun":"moon")+'</button>'}
function syncThemeButtons(){let dark=document.documentElement.dataset.theme==="dark",label=dark?"Switch to light theme":"Switch to dark theme";document.querySelectorAll("[data-action=theme]").forEach(button=>{button.setAttribute("aria-label",label);button.title=label;button.setAttribute("aria-pressed",String(dark));button.innerHTML=ico(dark?"sun":"moon")})}
function setTheme(dark,persist){let mode=dark?"dark":"light";document.documentElement.dataset.theme=mode;document.documentElement.style.colorScheme=mode;if(persist)localStorage.setItem("rounds-theme",mode);let meta=document.querySelector('meta[name="theme-color"]');if(meta)meta.content=dark?"#09090b":"#ffffff";syncThemeButtons()}
function toggleTheme(){setTheme(document.documentElement.dataset.theme!=="dark",true)}
window.addEventListener("rounds-theme-change",syncThemeButtons);
let pendingActionCandidate=null;
function safePayload(opt){try{return JSON.parse(opt?.body||"{}")}catch{return{}}}
function pendingLabel(url,opt,button){let method=String(opt?.method||"GET").toUpperCase(),path=String(url).replace(/^https?:\/\/[^/]+/,"").split("?")[0],name=(button?.getAttribute("aria-label")||button?.title||"").toLowerCase();if(path.endsWith("/api/login"))return"Signing in…";if(path.endsWith("/api/logout"))return"Signing out…";if(path.endsWith("/api/schedules/import"))return"Importing schedules…";if(/^\/api\/rounds\/[^/]+\/claim$/.test(path))return"Claiming room check…";if(/^\/api\/rounds\/[^/]+\/complete$/.test(path))return"Saving room check…";if(/^\/api\/rounds\/[^/]+\/resolve$/.test(path))return"Resolving issue…";if(/^\/api\/rounds\/[^/]+$/.test(path)&&method==="GET")return"Loading history…";if(path==="/api/buildings"&&method==="POST")return"Adding building…";if(/^\/api\/buildings\/[^/]+$/.test(path))return method==="DELETE"?"Deleting building…":method==="PATCH"?(safePayload(opt).archived?"Archiving building…":"Restoring building…"):"Saving building…";if(path==="/api/rooms/bulk"&&method==="POST")return"Adding rooms…";if(path==="/api/rooms"&&method==="POST")return"Adding room…";if(/^\/api\/rooms\/[^/]+$/.test(path))return method==="DELETE"?"Deleting room…":method==="PATCH"?(safePayload(opt).archived?"Archiving room…":"Restoring room…"):"Saving room…";if(path==="/api/schedules"&&method==="POST")return"Adding schedule…";if(/^\/api\/schedules\/[^/]+$/.test(path))return method==="DELETE"?"Deleting schedule…":method==="PATCH"?(safePayload(opt).archived?"Archiving schedule…":"Restoring schedule…"):method==="PUT"?(name.includes("pause")?"Pausing schedule…":name.includes("resume")?"Resuming schedule…":"Saving schedule…"):"Saving schedule…";if(path==="/api/users"&&method==="POST")return"Creating account…";if(/^\/api\/users\/[^/]+$/.test(path))return method==="DELETE"?"Deleting account…":method==="PATCH"?(safePayload(opt).archived?"Archiving account…":"Restoring account…"):"Saving account…";return method==="GET"?"Loading…":"Saving…"}
function setButtonBusy(button,label){if(!button||!button.isConnected)return()=>{};let old={html:button.innerHTML,disabled:button.disabled,aria:button.getAttribute("aria-label"),title:button.getAttribute("title")},compact=button.classList.contains("record-action")||!button.textContent.trim();button.disabled=true;button.setAttribute("aria-busy","true");if(compact){button.innerHTML='<span class="button-spinner" aria-hidden="true"></span>';button.setAttribute("aria-label",label);button.title=label}else button.innerHTML='<span class="button-spinner" aria-hidden="true"></span><span>'+esc(label)+'</span>';return()=>{if(!button.isConnected)return;button.innerHTML=old.html;button.disabled=old.disabled;button.removeAttribute("aria-busy");if(old.aria===null)button.removeAttribute("aria-label");else button.setAttribute("aria-label",old.aria);if(old.title===null)button.removeAttribute("title");else button.setAttribute("title",old.title)}}
const pendingFormRestores=new WeakMap();
function formBusyLabel(form,button){let id=form.id,text=(button?.textContent||"").trim().toLowerCase();if(id==="login-form")return"Signing in...";if(id==="room-form")return text.includes("add room")?"Adding room...":"Saving room...";if(id==="bulk-room-form")return"Adding rooms...";if(id==="building-form")return text.includes("add building")?"Adding building...":"Saving building...";if(id==="schedule-form")return"Adding schedule...";if(id==="planner-form")return"Saving schedules...";if(id==="schedule-edit-form")return"Saving schedule...";if(id==="staff-form")return"Creating account...";if(id==="staff-edit-form")return"Saving account...";if(id==="check-form")return"Saving room check...";return"Saving..."}
function lockPendingForm(form,button){if(form.dataset.pending==="true")return false;form.dataset.pending="true";pendingFormRestores.set(form,setButtonBusy(button,formBusyLabel(form,button)));return true}
function releasePendingForm(form){if(!form)return;let restore=pendingFormRestores.get(form);pendingFormRestores.delete(form);delete form.dataset.pending;restore?.()}
async function withButtonBusy(button,label,action){let restore=setButtonBusy(button,label);try{return await action()}finally{restore()}}
document.addEventListener("click",e=>{let button=e.target.closest("button");if(!button||button.disabled)return;let candidate={button,form:null};pendingActionCandidate=candidate;queueMicrotask(()=>{if(pendingActionCandidate===candidate)pendingActionCandidate=null})},true);
document.addEventListener("submit",e=>{let form=e.target;if(form.id==="grid-entry"||!form?.matches?.("form"))return;if(form.dataset.pending==="true"){e.preventDefault();e.stopImmediatePropagation();return}let button=e.submitter||form.querySelector('button[type="submit"],input[type="submit"]')||(form.id?document.querySelector('[form="'+form.id+'"]'):null);lockPendingForm(form,button);form.querySelector(".form-error")?.remove();let candidate={button,form};pendingActionCandidate=candidate;queueMicrotask(()=>{if(pendingActionCandidate===candidate)pendingActionCandidate=null})},true);
async function api(url,opt){let candidate=pendingActionCandidate;pendingActionCandidate=null;let restore=null,form=candidate?.form;if(candidate&&!form)restore=setButtonBusy(candidate.button,pendingLabel(url,opt,candidate.button));if(form&&!pendingFormRestores.has(form))lockPendingForm(form,candidate.button);try{if(window.roundsSupabaseSetupError)throw Error(window.roundsSupabaseSetupError);if(window.roundsSupabase)return await window.roundsSupabase.api(url,opt);let r=await fetch(url,{credentials:"same-origin",headers:{"Content-Type":"application/json"},...(opt||{})});let j=await r.json().catch(()=>({}));if(!r.ok)throw Error(j.error||"Request failed.");return j}catch(error){if(form)releasePendingForm(form);throw error}finally{restore?.()}}
function toast(title,msg,type){let isError=type==="error"||/^(could not|unable to|delete failed)/i.test(title),n=document.createElement("div");n.className="toast"+(isError?" toast-error":"");n.setAttribute("role",isError?"alert":"status");n.innerHTML='<span class="toast-mark">'+ico(isError?"alert":"check",12)+'</span><div class="toast-copy"><strong>'+esc(title)+'</strong>'+esc(msg||"")+'</div>';$("#toast-region").append(n);setTimeout(()=>n.remove(),3800)}
async function finishDialogSave(form,title,detail){
  const modal=form.closest("dialog");
  if(modal?.open)modal.close();
  toast(title,detail);
  try{await load()}catch(error){toast("Saved, but refresh failed",error.message,"error")}
}
function showFormError(form,message){if(!form)return;if(!form.isConnected||form.closest("dialog")?.open===false)return toast("Could not save",message,"error");releasePendingForm(form);let error=form.querySelector(".form-error");if(!error){error=document.createElement("div");error.className="form-error";error.setAttribute("role","alert");error.tabIndex=-1;form.prepend(error)}error.textContent=message||"Could not save. Review the form and try again.";error.focus({preventScroll:false})}
function isArchivedRecord(item){return !!item&&(item.archived===true||item.active===false)}
function isArchivedLocation(room){if(!room)return true;let building=s.data?.buildings.find(item=>item.id===room.buildingId);return isArchivedRecord(room)||isArchivedRecord(building)}
function archiveTabs(kind,activeCount,archivedCount){let current=s.archiveView[kind]||"active";return '<div class="archive-tabs" role="group" aria-label="Record filter"><button class="archive-tab'+(current==="active"?" selected":"")+'" type="button" data-action="archive-view" data-kind="'+kind+'" data-view="active" aria-pressed="'+(current==="active")+'">Active <span>'+activeCount+'</span></button><button class="archive-tab'+(current==="archived"?" selected":"")+'" type="button" data-action="archive-view" data-kind="'+kind+'" data-view="archived" aria-pressed="'+(current==="archived")+'">Archived <span>'+archivedCount+'</span></button></div>'}
function recordButton(action,entity,id,label,icon){return '<button class="icon-button record-action" type="button" data-action="'+action+'" data-entity="'+entity+'" data-id="'+esc(id)+'" aria-label="'+esc(label)+'" title="'+esc(label)+'">'+ico(icon,15)+'</button>'}
function recordActions(entity,id,label,archived,inherited){if(s.data.demo)return"";return '<div class="record-actions">'+recordButton("record-edit",entity,id,"Edit "+label,"edit")+(inherited?"":recordButton(archived?"record-restore":"record-archive",entity,id,(archived?"Restore ":"Archive ")+label,archived?"restore":"archive"))+recordButton("record-delete",entity,id,"Delete "+label,"trash")+'</div>'}
function confirmAction(title,description,label,danger){return new Promise(resolve=>{let accepted=false;dialog(title,description,'<p class="confirm-copy">'+esc(danger?"This action is permanent. Use Archive when you need to keep the record and its history.":"Archived records disappear from active staff workflows and can be restored later.")+'</p>','<button class="button" data-action="close">Cancel</button><button class="button '+(danger?"delete":"primary")+'" id="confirm-action" type="button">'+esc(label)+'</button>');let d=$("#dialog");d.addEventListener("close",()=>resolve(accepted),{once:true});$("#confirm-action").onclick=()=>{accepted=true;d.close()}})}
function archiveEntityName(entity){return({buildings:"Building",rooms:"Room",schedules:"Schedule",users:"IT Staff account"})[entity]||"Record"}
async function archiveRecord(entity,id,archived,label,button){
  let verb=archived?"archive":"restore";
  return withButtonBusy(button,(archived?"Archiving ":"Restoring ")+label.toLowerCase()+".",async()=>{
    try{await api("/api/"+entity+"/"+encodeURIComponent(id),{method:"PATCH",body:JSON.stringify({archived})});await load();toast(label+(archived?" archived":" restored"),archived?"It can be restored from the Archived view.":"It is available in active workspace lists again.")}
    catch(error){toast("Could not "+verb+" "+label.toLowerCase(),error.message,"error")}
  })
}
function deleteFailureMessage(error){let message=String(error?.message||"");if(/completed room checks/i.test(message))return "This account completed room checks. Archive it to preserve check history.";if(/uploaded room-check photos/i.test(message))return "This account has uploaded room-check photos. Archive it to preserve those records.";if(/23503|foreign key|violates.*constraint|constraint.*violat/i.test(message))return "Other records still depend on this item. Archive it instead so check history stays intact.";return message||"The record could not be deleted."}
function recordDisplayName(entity,id,fallback){
  let list=entity==="buildings"?s.data.buildings:entity==="rooms"?s.data.rooms:entity==="schedules"?s.data.schedules:s.data.users,item=list?.find(x=>x.id===id);
  if(!item)return fallback;
  if(entity==="rooms")return "Room "+(item.roomNumber||"")+" · "+(item.name||"Unnamed room");
  if(entity==="schedules")return (item.course||"Schedule")+" · "+(item.instructor||"");
  return item.name||fallback;
}
async function deleteEntity(entity,id,label,button){
  let name=recordDisplayName(entity,id,label);
  if(!await confirmAction("Delete "+name+"?","This permanently removes the "+label+". Existing check history can prevent deletion.","Delete permanently",true))return;
  return withButtonBusy(button,"Deleting "+label.toLowerCase()+".",async()=>{
    try{await api("/api/"+entity+"/"+encodeURIComponent(id),{method:"DELETE"});await load();toast(label+" deleted","The record was permanently removed.")}
    catch(error){toast("Could not delete "+label.toLowerCase(),deleteFailureMessage(error),"error")}
  })
}
function statusOf(t){if(t.issueStatus==="open")return"issue";if(t.issueStatus==="resolved")return"resolved";if(t.completedAt)return"checked";let start=new Date(t.date+"T"+t.schedule.startTime+":00+08:00").getTime(),delta=Date.now()-start;if(delta>25*60000)return"overdue";if(t.claimedBy)return"progress";return delta<0?"upcoming":"due"}
function labelStatus(x){return({due:"Due now",overdue:"Overdue",checked:"Checked",issue:"Issue open",progress:"In progress",upcoming:"Upcoming",resolved:"Resolved"})[x]||x}
const tasks=()=>(s.data?.rounds||[]).filter(t=>!isArchivedLocation(s.data.rooms.find(r=>r.id===t.room.id)));
function statusSignature(){return tasks().map(t=>t.id+":"+statusOf(t)).join("|")}
function liveStatus(){return '<span class="network-state '+(s.live?"online":"offline")+'">'+(s.live?"Live updates":"Connecting")+'</span>'}
function counts(){let a=tasks().map(statusOf);return{total:a.length,due:a.filter(x=>x==="due"||x==="progress").length,over:a.filter(x=>x==="overdue").length,issue:a.filter(x=>x==="issue").length,done:a.filter(x=>x==="checked"||x==="resolved").length,up:a.filter(x=>x==="upcoming").length}}
function nav(){let a=[["overview","grid","Overview"],["rounds","rounds","Room rounds"],["schedule","calendar","Schedule"],["rooms","building","Buildings & rooms"],["team","users","Team"],["activity","activity","Activity"],["timetable","calendar",s.user.role==="admin"?"Schedule planner":"Room timetable"]];return s.user.role==="admin"?a:a.filter(x=>["overview","rounds","activity","timetable"].includes(x[0]))}
function title(){return({overview:"Overview",rounds:"Room rounds",schedule:"Schedule",timetable:s.user.role==="admin"?"Schedule planner":"Room timetable","schedule-planner":"Room planner",rooms:"Buildings & rooms",team:"Team",activity:"Activity"})[s.page]||"Overview"}
function navItem(item,mobile){let id=item[0],n=id==="rounds"?tasks().filter(t=>["due","overdue","issue"].includes(statusOf(t))).length:0,active=id==="schedule"?(s.page==="schedule"||s.page==="schedule-planner"):s.page===id;return '<button class="'+(mobile?"mobile-nav-link":"nav-link")+(active?" active":"")+'" data-page="'+id+'"'+(id==="rounds"?' aria-label="Room rounds'+(!mobile&&n?', '+n+' checks due, overdue or with open issues':'')+'"':'')+'>'+ico(item[1])+'<span>'+esc(mobile&&id==="rooms"?"Buildings":item[2])+(!mobile&&n?'<small class="nav-rounds-note">Due, overdue &amp; open issues</small>':'')+'</span>'+(!mobile&&id==="rounds"?'<span class="nav-count" data-pending-count '+(n?"":"hidden")+'>'+n+"</span>":"")+"</button>"}
function demoBanner(){if(!s.data.demo||localStorage.getItem("rounds-hide-demo")==="1")return"";return '<div class="demo-banner">'+ico("shield")+'<span><strong>Demo workspace.</strong> Local JSON mode supports adding records and room checks. Full record management requires the Supabase workspace.</span><button class="banner-dismiss" data-action="dismiss" aria-label="Dismiss">'+ico("close",13)+"</button></div>"}
function login(error,email){
  roomDrafts.clear();
  s.schedulePlanner={buildingId:"",roomId:"",roomQuery:"",activeDay:1,drafts:[]};
  s.importRows=[];
  gridClip=gridBrush=gridSelection=gridPlan=null;
  app.innerHTML='<main class="login-shell"><section class="login-story"><div class="brand"><div class="brand-mark"><span></span><span></span><span></span></div><div class="brand-copy"><span class="brand-name">Rounds</span></div></div><div class="login-story-content"><div class="login-eyebrow">Campus IT operations</div><h1 class="login-heading">Every room,<br><em>accounted for.</em></h1><p class="login-story-copy">A shared rounds queue for classroom handoffs, equipment checks, and issues that need follow-up.</p><div class="login-feature-strip"><span class="login-feature">'+ico("calendar")+'Schedule-led checks</span><span class="login-feature">'+ico("monitor")+'Room PC and display status</span><span class="login-feature">'+ico("users")+'Shared across the team</span></div></div><div class="login-story-foot">Responsive workspace for desktop and mobile rounds.</div></section><section class="login-panel"><div class="login-card"><div class="login-brand"><div class="brand-mark"><span></span><span></span><span></span></div><span class="brand-name">Rounds</span>'+themeToggleButton()+'</div><h2 class="login-title">Sign in to your workspace</h2><p class="login-subtitle">Use your Admin or IT Staff account to continue.</p><form class="login-form" id="login-form"><label class="form-field"><span class="form-label">Work email</span><input class="text-input" name="email" type="email" autocomplete="username" placeholder="name@school.edu" value="'+esc(email||"")+'" required></label><label class="form-field"><span class="form-label">Password</span><input class="text-input" name="password" type="password" autocomplete="current-password" required></label><div class="login-error '+(error?"show":"")+'" role="alert">'+esc(error||"")+'</div><button class="button primary login-submit">Sign in</button></form><div class="login-help">Use the account created in Supabase Auth.</div></div></section></main>';
  if(error)$("#login-form [name=password]").focus();
  $("#login-form").onsubmit=async e=>{e.preventDefault();let f=new FormData(e.currentTarget);try{let r=await api("/api/login",{method:"POST",body:JSON.stringify({email:f.get("email"),password:f.get("password")})});s.user=r.user;await load();connect()}catch(err){login(err.message,f.get("email"))}}
}
function pageContent(){if(s.page==="overview")return overview();if(s.page==="rounds")return roundsPage();if(s.page==="timetable")return timetablePage();if(s.page==="schedule"&&s.user.role==="admin")return schedulePage();if(s.page==="schedule-planner"&&s.user.role==="admin")return schedulePlannerPage();if(s.page==="rooms"&&s.user.role==="admin")return roomsPage();if(s.page==="team"&&s.user.role==="admin")return teamPage();return activityPage()}
const overviewBrand='<button type="button" class="brand" data-page="overview" aria-label="Rounds · Overview"><span class="brand-mark" aria-hidden="true"><span></span><span></span><span></span></span><span class="brand-name">Rounds</span></button>';
function render(){if($("#dialog")?.open)return;if(!s.user||!s.data)return login("");let n=nav(),pending=tasks().filter(t=>["due","overdue","issue"].includes(statusOf(t))).length,mobile=s.user.role==="admin"?[n[0],n[1],n[3],["more","more","More"]]:[n[0],n[1],n[2],["more","more","More"]];
app.innerHTML='<div class="app-shell"><aside class="sidebar">'+overviewBrand+'<div class="nav-label">Workspace</div><nav class="nav-list" aria-label="Main navigation">'+n.map(x=>navItem(x,false)).join("")+'</nav></aside><main class="main-area"><header class="topbar"><div class="topbar-left">'+overviewBrand+'<span class="crumb">Workspace</span><span class="crumb">/</span><span class="crumb-current">'+esc(title())+'</span></div><div class="topbar-right"><span class="date-chip">'+ico("calendar")+'<span>'+esc(dateLabel())+'</span></span>'+themeToggleButton()+'<div class="relative"><button class="icon-button" data-action="notice" aria-label="Recent activity">'+ico("bell")+'</button>'+'<span class="notification-dot" data-pending-dot '+(pending?"":"hidden")+'></span>'+(s.notice?noticeMenu():"")+'</div><div class="relative"><button class="user-button" data-action="menu"><span class="avatar">'+esc(initials(s.user.name))+'</span><span><span class="user-name">'+esc(s.user.name)+'</span><span class="user-role">'+(s.user.role==="admin"?"Admin":"IT Staff")+'</span></span>'+ico("down",12)+'</button>'+(s.menu?userMenu():"")+'</div></div></header><div class="page-wrap">'+demoBanner()+pageContent()+'</div></main><nav class="mobile-bottom-nav" aria-label="Mobile navigation">'+mobile.map(x=>navItem(x,true)).join("")+'</nav>'+mobileMoreMenu()+'<dialog id="dialog" class="dialog"></dialog></div>';
bind();
}
function noticeMenu(){return '<div class="popover"><div class="nav-label">Recent activity</div>'+s.data.audit.slice(0,5).map(x=>'<div class="popover-item">'+ico("activity",13)+'<span>'+esc(x.action)+' · '+esc(x.actor)+'</span></div>').join("")+'</div>'}
function userMenu(){return '<div class="popover"><div class="popover-item">'+ico("users",13)+'<span>'+esc(s.user.email)+'</span></div><div class="popover-separator"></div>'+'<button class="popover-item" data-action="logout">'+ico("logout",13)+'<span>Sign out</span></button></div>'}
function mobileMoreMenu(){if(!s.more)return "";let pinned=s.user.role==="admin"?["overview","rounds","rooms"]:["overview","rounds","activity"],links=nav().filter(x=>!pinned.includes(x[0]));return '<div class="mobile-more-layer"><button class="mobile-more-scrim" data-action="close-more" aria-label="Close more navigation"></button><nav class="mobile-more-menu" aria-label="More navigation"><div class="more-menu-head"><strong>More pages</strong><button class="icon-button" data-action="close-more" aria-label="Close">'+ico("close",14)+'</button></div>'+links.map(x=>'<button class="more-nav-link" data-page="'+x[0]+'">'+ico(x[1])+'<span>'+esc(x[2])+'</span></button>').join("")+'<button class="more-menu-action" data-action="logout">'+ico("logout")+'<span>Sign out</span></button></nav></div>'}
function heading(h,d,actions){return '<div class="heading-row"><div><h1 class="page-title">'+esc(h)+'</h1><p class="page-desc">'+esc(d)+'</p></div>'+(actions?'<div class="page-actions">'+actions+"</div>":"")+"</div>"}
function stat(label,value,note,kind,ic,rule,overdueLink=false){
  const title=overdueLink?'<button class="stat-link" data-page="rounds" data-overdue aria-label="'+value+' overdue '+(value===1?'check':'checks')+'">'+esc(label)+'</button>':'<span class="stat-label">'+esc(label)+'</span>';
  return '<article class="stat-card"><div class="stat-top">'+title+'<span class="stat-icon">'+ico(ic)+'</span></div><div class="stat-value-row"><strong class="stat-value">'+value+'</strong><span class="stat-note '+(kind||"")+'">'+esc(note)+'</span></div><div class="stat-rule">'+esc(rule)+'</div></article>'}
function badge(t){let x=statusOf(t);return '<span class="status '+x+'" data-status-id="'+esc(t.id)+'">'+labelStatus(x)+"</span>"}
function roomBlock(t){return '<div class="round-room"><span class="room-icon">'+ico("building")+'</span><span class="round-info"><span class="round-room-name">'+esc(t.room.name)+'</span><span class="round-building">'+esc(t.building.name)+' · Room '+esc(t.room.roomNumber)+' · Floor '+esc(t.room.floor)+'</span></span></div>'}
function row(t){let btn=t.completedAt?(t.issueStatus==="open"&&s.user.role==="admin"?'<button class="button small" data-action="resolve" data-id="'+t.id+'">Resolve</button>':'<button class="button small subtle" data-action="view" data-id="'+t.id+'">View check</button>'):(t.claimedBy&&t.claimedBy!==s.user.id?'<span class="fine-print">In progress · '+esc(t.assignee?.name||"another staff member")+'</span>':'<button class="button small '+(s.user.role==="staff"?"primary":"")+'" data-action="check" data-id="'+t.id+'">'+(t.claimedBy?"Continue check":"Check room")+"</button>");return '<div class="round-row">'+roomBlock(t)+'<div class="round-course"><span class="round-course-name">'+esc(t.schedule.course)+'</span><span class="round-instructor">'+esc(t.schedule.instructor)+(t.schedule.section?" · "+esc(t.schedule.section):"")+'</span></div><div class="round-time">'+fmtTime(t.schedule.startTime)+" "+badge(t)+'</div><div class="round-right">'+btn+"</div></div>"}
function empty(title,copy,btn){return '<div class="empty-state"><span class="empty-icon">'+ico("rounds")+'</span><h3 class="empty-title">'+esc(title)+'</h3><p class="empty-copy">'+esc(copy)+'</p>'+(btn||"")+"</div>"}
function activity(limit,interactive){
  let all=s.data.audit||[],a=interactive?all.slice():all.slice(0,limit||20);
  if(interactive){
    let state=s.lists.activity;
    if(state.search){let q=state.search.toLowerCase();a=a.filter(x=>(x.action+" "+x.detail+" "+x.actor).toLowerCase().includes(q))}
    a=sortList(a,{date:(x,y)=>new Date(x.createdAt)-new Date(y.createdAt),action:(x,y)=>textCompare(x.action,y.action),person:(x,y)=>textCompare(x.actor,y.actor)},state.sort);
    a=a.slice(0,limit||50);
  }
  if(!a.length){
    let title=interactive&&s.lists.activity.search?"No activity matches your search":"No activity recorded yet";
    let copy=interactive&&s.lists.activity.search?"Try a different search or reset the list filters.":"Updates to staff, schedules, rooms, and checks will appear here.";
    return '<div class="activity-empty"><strong>'+esc(title)+'</strong><span>'+esc(copy)+'</span></div>';
  }
  return '<div class="activity-list">'+a.map(x=>'<div class="activity-item"><span class="activity-mark"></span><div class="activity-copy"><strong>'+esc(x.action)+'</strong> · '+esc(x.detail)+'<span class="activity-time">'+esc(x.actor)+' · '+new Intl.DateTimeFormat("en-PH",{timeZone:"Asia/Manila",hour:"numeric",minute:"2-digit"}).format(new Date(x.createdAt))+"</span></div></div>").join("")+"</div>";
}
function scheduleActions(){
  return '<button class="button primary" data-page="timetable">'+ico("calendar")+'Open schedule planner</button>'+
    '<button class="button" data-action="schedule">'+ico("plus")+'Add one class</button>'+
    '<button class="button" data-action="import">'+ico("upload")+'Import Excel</button>';
}
function overview(){let c=counts(),acts=s.user.role==="admin"?scheduleActions():'<button class="button primary" data-page="rounds">'+ico("rounds")+'Open my rounds</button>',list=tasks().filter(t=>["due","overdue","issue","progress","upcoming"].includes(statusOf(t))).slice(0,5);let cover=s.data.buildings.filter(b=>!isArchivedRecord(b)).map(b=>{let a=tasks().filter(t=>t.building?.id===b.id),done=a.filter(t=>["checked","resolved"].includes(statusOf(t))).length,p=a.length?Math.round(done/a.length*100):0;return '<div class="coverage-row"><span class="coverage-name">'+esc(b.name)+'</span><span class="coverage-track"><span class="coverage-fill" style="display:block;width:'+p+'%"></span></span><span class="coverage-value">'+done+'/'+a.length+'</span></div>'}).join("");return heading(s.user.role==="admin"?"Room rounds overview":"Your room rounds",s.user.role==="admin"?"Today’s room handoffs and check status across campus.":"Rooms that need your attention, sorted by scheduled handoff.",acts)+'<section class="stats-grid">'+stat("Checks today",c.total,"scheduled","","rounds","Across active room schedules")+stat("Due / in progress",c.due,c.due?"Needs a check or is in progress":"No check pending",c.due?"warn":"","clock","Triggered by instructor handoffs")+stat("Overdue",c.over,s.user.role==="staff"?(c.over===1?"overdue check":"overdue checks"):c.over?"Needs follow-up":"All checks on time",c.over?"warn":"good","alert","Unfinished for more than 25 minutes",s.user.role==="staff")+stat("Open issues",c.issue,c.issue?"Requires follow-up":"No open display issues",c.issue?"warn":"good","monitor","Display or laptop/HDMI findings")+'</section>'+(c.issue?'<div class="page-alert">'+ico("alert",14)+' '+c.issue+' room issue(s) need follow-up. Issues stay open until resolved.</div>':"")+'<section class="panel"><div class="panel-head"><div><h2 class="panel-title">Room checks</h2><span class="panel-sub">'+esc(dateLabel())+' · Instructor handoffs and room status</span></div><button class="button small subtle" data-page="rounds">View all</button></div>'+(list.length?'<div class="round-list">'+list.map(row).join("")+'</div><div class="panel-foot"><span>'+c.done+' checked · '+c.up+' upcoming</span>'+liveStatus()+'</div>':empty("No room checks scheduled","Add a room schedule to create the first handoff check.",s.user.role==="admin"?'<button class="button small" data-page="timetable">'+ico("calendar")+'Open schedule planner</button>':""))+'</section><div class="panel-grid"><section class="panel"><div class="panel-head"><div><h2 class="panel-title">Building coverage</h2><span class="panel-sub">Checks completed today</span></div>'+(s.user.role==="admin"?'<button class="button small subtle" data-page="rooms">Manage rooms</button>':'')+'</div>'+(cover?'<div class="coverage-list">'+cover+"</div>":empty("No buildings yet","Add a building to organize rooms."))+'</section><section class="panel"><div class="panel-head"><div><h2 class="panel-title">Recent activity</h2><span class="panel-sub">Latest changes from the team</span></div><button class="button small subtle" data-page="activity" data-activity-view="team">View all</button></div>'+activity(4)+"</section></div>"}
function openIssuesPage(){
  const issues=s.data.openIssues;
  const current=issues?.page===s.issuePage?issues:null;
  const entries=current?.rounds||[];
  const back='<button class="button" data-action="open-issues">Today\'s rounds</button>';
  const content=entries.map(t=>'<div class="round-row">'+roomBlock(t)+
    '<div class="round-course"><span class="round-course-name">'+esc(t.schedule.course)+'</span><span>'+esc(t.date)+'</span>'+
    '<ul>'+t.openIssues.map(description=>'<li>'+esc(description)+'</li>').join('')+'</ul></div>'+
    '<div class="round-right"><button class="button small subtle" data-action="history-view" data-id="'+esc(t.id)+'">View check</button>'+
    (s.user.role==="admin"?'<button class="button small" data-action="resolve" data-id="'+esc(t.id)+'">Resolve</button>':'')+'</div></div>').join('');
  const pageButton=(page,label)=>'<button class="button small" data-action="open-issues" data-issue-page="'+page+'">'+label+'</button>';
  return heading("Open issues","Review unresolved room issues from any date.",back)+'<section class="panel">'+
    (entries.length?'<div class="round-list">'+content+'</div>':current?
      empty("No open issues","Resolved issues remain in check history."):
      '<div class="panel-foot" role="status">Loading open issues...</div>')+
    (current?'<div class="panel-foot">'+(current.page>0?pageButton(current.page-1,"Previous"):'')+
      '<span>Page '+(current.page+1)+'</span>'+(current.hasMore?pageButton(current.page+1,"Next"):'')+'</div>':'')+'</section>';
}
function roundsPage(){
  if(s.issuePage!==null&&!s.data.demo)return openIssuesPage();let state=s.lists.rounds,a=tasks();if(state.building!=="all")a=a.filter(t=>t.building.id===state.building);if(state.status!=="all")a=a.filter(t=>statusOf(t)===state.status);if(state.search){let q=state.search.toLowerCase();a=a.filter(t=>(t.room.name+" "+t.room.roomNumber+" "+t.building.name+" "+t.schedule.instructor+" "+t.schedule.course+" "+t.schedule.section).toLowerCase().includes(q))}a=sortList(a,{time:(x,y)=>x.schedule.startTime.localeCompare(y.schedule.startTime),room:(x,y)=>textCompare(x.room.roomNumber,y.room.roomNumber),building:(x,y)=>textCompare(x.building.name,y.building.name),instructor:(x,y)=>textCompare(x.schedule.instructor,y.schedule.instructor),status:(x,y)=>textCompare(labelStatus(statusOf(x)),labelStatus(statusOf(y)))},state.sort);let statuses=[["all","All statuses"],["due","Due now"],["overdue","Overdue"],["progress","In progress"],["checked","Checked"],["resolved","Resolved"],["issue","Issue open"],["upcoming","Upcoming"]],filters=[{key:"building",label:"Filter by building",options:[["all","All buildings"],...s.data.buildings.map(b=>[b.id,b.name])]},{key:"status",label:"Filter by status",options:statuses}],sorts=[["time_asc","Time: earliest"],["time_desc","Time: latest"],["room_asc","Room: low to high"],["room_desc","Room: high to low"],["building_asc","Building: A–Z"],["instructor_asc","Instructor: A–Z"],["status_asc","Status"]];return heading("Today’s rounds","Check scheduled instructor handoffs and record what you find.",s.data.demo?"":'<button class="button" data-action="open-issues" data-issue-page="0">Open issues</button>')+'<section class="panel">'+listControls("rounds","Search rooms, buildings, or instructors",sorts,filters)+(a.length?'<div class="round-list">'+a.map(row).join("")+'</div><div class="panel-foot"><span>'+a.length+' checks</span>'+liveStatus()+'</div>':empty("No checks match these filters","Adjust the filters or reset them to see more rounds."))+"</section>"}
function scheduleRow(x){let r=s.data.rooms.find(y=>y.id===x.roomId),b=r&&s.data.buildings.find(y=>y.id===r.buildingId),days=x.days.map(d=>DAYS[d]).join(", "),inherited=!x.archived&&isArchivedLocation(r),hidden=!!x.archived||inherited,state=hidden?(x.archived?"Archived":"Hidden by location"):x.active?"Active":"Paused",actions=s.data.demo?"":recordButton("edit-schedule","schedules",x.id,"Edit schedule","edit")+(hidden?"":'<button class="icon-button record-action" data-action="toggle-schedule" data-id="'+esc(x.id)+'" aria-label="'+(x.active?'Pause':'Resume')+' schedule" title="'+(x.active?'Pause':'Resume')+' schedule">'+ico(x.active?'pause':'play',15)+'</button>')+(inherited?"":recordButton(x.archived?"record-restore":"record-archive","schedules",x.id,(x.archived?"Restore":"Archive")+" schedule",x.archived?"restore":"archive"))+recordButton("record-delete","schedules",x.id,"Delete schedule","trash");return '<div class="schedule-row '+(hidden?'archived':x.active?'':'paused')+'"><div class="schedule-room">'+esc(b?.code||"-")+' · '+esc(r?.roomNumber||"Room")+'</div><div><span class="schedule-instructor">'+esc(x.instructor)+'</span><span class="schedule-section">'+esc(x.section||"Instructor")+'</span></div><div class="schedule-course">'+esc(x.course)+'</div><div class="schedule-time">'+fmtTime(x.startTime)+'-'+fmtTime(x.endTime)+'<span class="schedule-section">'+esc(days)+'</span></div><div class="schedule-action"><span class="schedule-state '+(hidden?'paused':x.active?'active':'paused')+'">'+esc(state)+'</span>'+actions+'</div></div>'}
function editScheduleForm(id){let item=s.data.schedules.find(x=>x.id===id);if(!item)return;let currentRoom=s.data.rooms.find(room=>room.id===item.roomId),selectedBuilding=currentRoom?.buildingId||activeBuildings()[0]?.id||'',buildings=s.data.buildings.filter(building=>building.id===selectedBuilding||!isArchivedRecord(building)),buildingOptions=buildings.map(building=>'<option value="'+esc(building.id)+'" '+(building.id===selectedBuilding?'selected':'')+'>'+esc(building.name)+(isArchivedRecord(building)?' · Archived':'')+'</option>').join(''),days=DAYS.map((day,index)=>'<label class="day-check"><input type="checkbox" name="days" value="'+index+'" '+(item.days.includes(index)?'checked':'')+'><span>'+day+'</span></label>').join(''),body='<form id="schedule-edit-form" class="form-grid"><label class="form-field"><span class="form-label">Building</span><select class="select form-control" name="buildingId" data-room-building required>'+buildingOptions+'</select></label><div class="form-field"><label class="form-label" for="edit-schedule-room-search">Room</label>'+roomPickerMarkup('edit-schedule-room',selectedBuilding,item.roomId,false)+'</div><label class="form-field"><span class="form-label">Instructor</span><input class="text-input" name="instructor" value="'+esc(item.instructor)+'" required></label><label class="form-field"><span class="form-label">Course or class</span><input class="text-input" name="course" value="'+esc(item.course)+'" required></label><label class="form-field"><span class="form-label">Section</span><input class="text-input" name="section" value="'+esc(item.section||'')+'"></label><label class="form-field"><span class="form-label">Start time</span><input class="text-input" name="startTime" type="time" value="'+item.startTime+'" required></label><label class="form-field"><span class="form-label">End time</span><input class="text-input" name="endTime" type="time" value="'+item.endTime+'" required></label><div class="form-field full"><span class="form-label">Repeats on</span><div class="day-picker">'+days+'</div><span class="form-hint">Overlapping room schedules are blocked.</span></div></form>';dialog('Edit schedule','Update the building, room, instructor, time, or recurring days.',body,'<button class="button" data-action="close">Cancel</button><button class="button primary" form="schedule-edit-form">Save changes</button>');$('#schedule-edit-form').onsubmit=async e=>{e.preventDefault();const form=e.currentTarget;let f=new FormData(form),roomId=f.get('roomId');if(!roomId)return showFormError(form,'Choose a room from the suggestions.');try{await api('/api/schedules/'+encodeURIComponent(item.id),{method:'PUT',body:JSON.stringify({roomId,instructor:f.get('instructor'),course:f.get('course'),section:f.get('section'),startTime:f.get('startTime'),endTime:f.get('endTime'),days:f.getAll('days').map(Number),active:item.active,updatedAt:item.updatedAt})});await finishDialogSave(form,'Schedule updated','Room handoffs use the updated schedule.')}catch(err){showFormError(form,err.message)}}}
function schedulePage(){
  let archivedView=s.archiveView.schedules==="archived",state=s.lists.schedules,acts=scheduleActions()+(s.data.demo?"":'<button class="button" type="button" data-action="replace-schedules">Replace schedules</button>')+'<button class="button" data-action="export-schedules">'+ico("download")+'Export active schedules</button>',all=s.data.schedules,isHidden=x=>!!x.archived||isArchivedLocation(s.data.rooms.find(r=>r.id===x.roomId)),buildingFor=x=>{let room=s.data.rooms.find(r=>r.id===x.roomId);return s.data.buildings.find(b=>b.id===room?.buildingId)},activeCount=all.filter(x=>!isHidden(x)).length,archivedCount=all.length-activeCount,a=all.filter(x=>isHidden(x)===archivedView);
  if(state.building!=="all")a=a.filter(x=>buildingFor(x)?.id===state.building);
  if(state.state!=="all")a=a.filter(x=>state.state==="archived"?isHidden(x):state.state==="active"?x.active&&!x.archived:!x.active&&!x.archived);
  if(state.search){let q=state.search.toLowerCase();a=a.filter(x=>{let room=s.data.rooms.find(r=>r.id===x.roomId),building=buildingFor(x);return [x.instructor,x.course,x.section,room?.name,room?.roomNumber,building?.name,building?.code,x.days.map(d=>DAYS[d]).join(" ")].join(" ").toLowerCase().includes(q)})}
  a=sortList(a,{time:(x,y)=>x.startTime.localeCompare(y.startTime),room:(x,y)=>{let rx=s.data.rooms.find(r=>r.id===x.roomId),ry=s.data.rooms.find(r=>r.id===y.roomId);return textCompare((buildingFor(x)?.code||"")+" "+(rx?.roomNumber||""),(buildingFor(y)?.code||"")+" "+(ry?.roomNumber||""))},instructor:(x,y)=>textCompare(x.instructor,y.instructor),course:(x,y)=>textCompare(x.course,y.course)},state.sort);
  let active=a.filter(x=>x.active&&!x.archived).length,paused=a.filter(x=>!x.active&&!x.archived).length,filters=[{key:"building",label:"Filter by building",options:[["all","All buildings"],...s.data.buildings.map(b=>[b.id,b.name])]},{key:"state",label:"Filter by schedule status",options:archivedView?[["all","All archived records"],["archived","Archived or hidden"]]:[["all","All statuses"],["active","Active"],["paused","Paused"]]}],sorts=[["time_asc","Start time: earliest"],["time_desc","Start time: latest"],["room_asc","Room: A to Z"],["instructor_asc","Instructor: A to Z"],["course_asc","Course: A to Z"]];
  return heading("Schedule","Plan a timetable, add one class, or import a spreadsheet.",acts)+'<section class="panel"><div class="panel-head"><div><h2 class="panel-title">Room schedule</h2><span class="panel-sub">'+(archivedView?archivedCount+" archived entries":active+" active · "+paused+" paused entries")+'</span></div><button class="button small" data-action="template">'+ico("download")+'Template</button></div><div class="record-toolbar">'+archiveTabs("schedules",activeCount,archivedCount)+'<span class="fine-print">Archived schedules do not create future handoff checks.</span></div>'+listControls("schedules","Search rooms, instructors, or courses",sorts,filters)+(a.length?'<div class="schedule-list">'+a.map(scheduleRow).join("")+'</div>':empty(archivedView?"No archived schedules":"No schedules match these filters",archivedView?"Archived schedules will appear here.":"Adjust the filters or reset them to see more schedules."))+'<div class="panel-foot"><span>Pausing keeps a schedule available to resume. Archiving hides it from active work.</span><span>'+esc(dateLabel())+'</span></div></section>'
}function roomsPage(){
  let archivedView=s.archiveView.rooms==="archived",state=s.lists.rooms,acts='<button class="button" data-action="building">'+ico("plus")+'Add building</button><button class="button primary" data-action="room">'+ico("plus")+'Add room</button>',all=s.data.buildings,ownArchivedRoom=r=>isArchivedRecord(r),activeBuildings=all.filter(b=>!isArchivedRecord(b)),archivedBuildings=all.filter(isArchivedRecord),activeRooms=s.data.rooms.filter(r=>!ownArchivedRoom(r)&&!isArchivedRecord(all.find(b=>b.id===r.buildingId))),archivedRooms=s.data.rooms.filter(r=>ownArchivedRoom(r)&&!isArchivedRecord(all.find(b=>b.id===r.buildingId))),activeCount=activeBuildings.length+activeRooms.length,archivedCount=archivedBuildings.length+archivedRooms.length,q=state.search.trim().toLowerCase();
  let grouped=all.filter(b=>archivedView?isArchivedRecord(b)||s.data.rooms.some(r=>r.buildingId===b.id&&ownArchivedRoom(r)):!isArchivedRecord(b));
  let roomInView=(r,b)=>archivedView?(isArchivedRecord(b)||ownArchivedRoom(r)):!ownArchivedRoom(r),buildingOptions=grouped.map(b=>[String(b.id),b.name]),floors=[...new Set(grouped.flatMap(b=>s.data.rooms.filter(r=>r.buildingId===b.id&&roomInView(r,b)).map(r=>String(r.floor))))].sort((a,b)=>Number(a)-Number(b)),filters=[{key:"building",label:"Filter by building",options:[["all","All buildings"],...buildingOptions]},{key:"floor",label:"Filter by floor",options:[["all","All floors"],...floors.map(f=>[f,"Floor "+f])]}];
  if(state.building!=="all")grouped=grouped.filter(b=>String(b.id)===state.building);
  let hasFilters=!!q||state.building!=="all"||state.floor!=="all";
  if(!state.sort.startsWith("room_")&&!state.sort.startsWith("floor_"))grouped=sortList(grouped,{building:(a,b)=>textCompare(a.name,b.name),code:(a,b)=>textCompare(a.code,b.code),floors:(a,b)=>Number(a.floors||0)-Number(b.floors||0)},state.sort);
  else grouped=sortList(grouped,{building:(a,b)=>textCompare(a.name,b.name)}, "building_asc");
  let rows=grouped.map(b=>{
    let buildingArchived=isArchivedRecord(b),buildingMatches=[b.name,b.code].join(" ").toLowerCase().includes(q),rr=s.data.rooms.filter(r=>r.buildingId===b.id&&roomInView(r,b));
    if(q&&!buildingMatches)rr=rr.filter(r=>[r.name,r.roomNumber,r.floor,(r.equipment||[]).join(" ")].join(" ").toLowerCase().includes(q));
    if(state.floor!=="all")rr=rr.filter(r=>String(r.floor)===state.floor);
    if(state.floor!=="all"&&!rr.length)return"";
    if(q&&!buildingMatches&&!rr.length)return"";
    let roomSort=state.sort.startsWith("room_")?state.sort:state.sort==="floor_asc"?"floor_asc":"room_asc";
    rr=sortList(rr,{room:(a,b)=>textCompare(a.roomNumber,b.roomNumber),name:(a,b)=>textCompare(a.name,b.name),floor:(a,b)=>Number(a.floor||0)-Number(b.floor||0)},roomSort);
    let collapsed=s.collapsedBuildings.has(String(b.id)),actions=recordActions("buildings",b.id,"building",buildingArchived,false),roomRows=rr.map(r=>{
      let inherited=buildingArchived&&!ownArchivedRoom(r),ownArchived=ownArchivedRoom(r),status=inherited?"Hidden with archived building":ownArchived?"Archived":"Active";
      return '<div class="room-row"><span class="room-icon">'+ico("building")+'</span><span class="room-main"><span class="room-list-title">'+esc(r.name)+' · '+esc(r.roomNumber)+'</span><span class="room-list-meta">Floor '+esc(r.floor)+' · '+esc(status)+' · '+s.data.schedules.filter(x=>x.roomId===r.id&&!x.archived).length+' schedules</span></span><span class="equipment-list">'+(r.equipment||[]).map(e=>'<span class="equipment-tag">'+esc(e)+'</span>').join("")+'</span>'+recordActions("rooms",r.id,"room",ownArchived,inherited)+'</div>'
    }).join("");
    return '<section class="panel"><div class="panel-head"><div><h2 class="panel-title">'+esc(b.name)+'</h2><span class="panel-sub">'+esc(b.code)+' · '+b.floors+' floors · '+rr.length+' '+(archivedView?"record(s) in this archive view":"visible rooms")+'</span></div><div class="building-panel-actions"><button class="icon-button building-collapse" type="button" data-action="building-collapse" data-id="'+esc(b.id)+'" aria-controls="building-rooms-'+esc(b.id)+'" aria-expanded="'+(!collapsed)+'" aria-label="'+(collapsed?"Expand ":"Collapse ")+esc(b.name)+' rooms" title="'+(collapsed?"Expand rooms":"Collapse rooms")+'">'+ico("down",14)+'</button><span class="record-status '+(buildingArchived?"archived":"")+'">'+(buildingArchived?"Archived":"Active building")+'</span>'+actions+'</div></div><div class="building-content" id="building-rooms-'+esc(b.id)+'"'+(collapsed?" hidden":"")+'>'+(rr.length?'<div class="room-list">'+roomRows+'</div>':empty(archivedView?"No archived rooms here":"No active rooms in this building",archivedView?"This building has no room records in the archive.":"Add a room to begin scheduling checks.",!buildingArchived?'<button class="button small" data-action="room" data-building="'+b.id+'">'+ico("plus")+'Add room</button>':""))+'</div></section>'
  }).filter(Boolean).join("");
  let sorts=[["building_asc","Building: A to Z"],["building_desc","Building: Z to A"],["code_asc","Building code: A to Z"],["floors_asc","Fewest floors first"],["room_asc","Room number: low to high"],["room_desc","Room number: high to low"],["floor_asc","Floor: low to high"]];
  return heading("Buildings & rooms","Organize classrooms and record the equipment staff check.",acts)+'<section class="panel record-panel"><div class="record-toolbar">'+archiveTabs("rooms",activeCount,archivedCount)+'<span class="fine-print">Archived buildings and rooms stay in check history.</span></div>'+listControls("rooms","Search buildings, rooms, or equipment",sorts,filters)+'</section><div class="section-gap">'+(rows||empty(hasFilters?"No buildings or rooms match these filters":archivedView?"Nothing archived yet":"No active buildings",hasFilters?"Adjust your filters or reset them.":"Create a building, then add its rooms.",!hasFilters&&!archivedView?'<button class="button primary" data-action="building">'+ico("plus")+'Add building</button>':""))+'</div>'
}function teamPage(){
  let archivedView=s.archiveView.team==="archived",state=s.lists.team,all=s.data.users.filter(x=>x.role==="staff"),isArchived=u=>u.archived===true||u.active===false,activeCount=all.filter(x=>!isArchived(x)).length,archivedCount=all.length-activeCount,a=all.filter(x=>isArchived(x)===archivedView);
  if(state.search){let q=state.search.toLowerCase();a=a.filter(x=>(x.name+" "+x.email).toLowerCase().includes(q))}
  a=sortList(a,{name:(x,y)=>textCompare(x.name,y.name),email:(x,y)=>textCompare(x.email,y.email),checks:(x,y)=>s.data.rounds.filter(t=>t.completedBy===x.id).length-s.data.rounds.filter(t=>t.completedBy===y.id).length},state.sort);
  let rows=[],cards=[];
  for(const x of a){
    let archived=isArchived(x),checks=s.data.rounds.filter(t=>t.completedBy===x.id).length,status='<span class="status '+(archived?"upcoming":"checked")+'">'+(archived?"Archived":"IT Staff")+'</span>',actions=recordActions("users",x.id,"staff account",archived,false);
    rows.push('<tr><td><div class="team-row"><span class="team-avatar">'+esc(initials(x.name))+'</span><span class="cell-strong">'+esc(x.name)+'</span></div></td><td>'+esc(x.email)+'</td><td>'+status+'</td><td>'+checks+' checks completed today</td><td>'+actions+'</td></tr>');
    cards.push('<article class="staff-card"><div class="staff-card-head"><div class="team-row"><span class="team-avatar">'+esc(initials(x.name))+'</span><span class="cell-strong">'+esc(x.name)+'</span></div>'+status+'</div><dl class="staff-card-details"><div><dt>Email</dt><dd>'+esc(x.email)+'</dd></div><div><dt>Round activity</dt><dd>'+checks+' checks completed today</dd></div></dl><div class="staff-card-actions">'+actions+'</div></article>');
  }
  let sorts=[["name_asc","Name: A to Z"],["name_desc","Name: Z to A"],["email_asc","Email: A to Z"],["checks_desc","Most checks"],["checks_asc","Fewest checks"]];
  return heading("Team","Admin-managed accounts for people completing room rounds.",'<button class="button primary" data-action="staff">'+ico("plus")+'Add IT Staff</button>')+'<section class="panel"><div class="panel-head"><div><h2 class="panel-title">IT Staff accounts</h2><span class="panel-sub">'+(archivedView?archivedCount+' archived accounts':activeCount+' active staff accounts')+'</span></div></div><div class="record-toolbar">'+archiveTabs("team",activeCount,archivedCount)+'<span class="fine-print">Deleting an account removes its login. Archive to keep it available for history.</span></div>'+listControls("team","Search staff names or email",sorts,[])+(a.length?'<div class="data-table-wrap team-table-wrap"><table class="data-table"><thead><tr><th>STAFF MEMBER</th><th>EMAIL</th><th>STATUS</th><th>ROUND ACTIVITY</th><th>ACTIONS</th></tr></thead><tbody>'+rows.join("")+'</tbody></table></div><div class="team-card-list">'+cards.join("")+'</div>':empty(archivedView?"No archived staff accounts":"No staff accounts match these filters",archivedView?"Archived accounts will appear here.":"Adjust the search or reset it to see more staff."))+'<div class="panel-foot"><span>Admin accounts cannot be edited or deleted here.</span><span>'+all.length+' staff accounts</span></div></section>'
}
function historyRow(x){let c=x.check||{},label=(value,dict)=>dict[value]||"Not recorded",when=new Intl.DateTimeFormat("en-PH",{timeZone:"Asia/Manila",month:"short",day:"numeric",hour:"numeric",minute:"2-digit"}).format(new Date(x.completedAt)),state=x.issueStatus==="open"?"issue":x.issueStatus==="resolved"?"resolved":"checked";return '<div class="history-row"><div class="history-when">'+esc(when)+'</div><div class="history-room"><strong>'+esc(x.room.name)+' · Room '+esc(x.room.roomNumber)+'</strong><span>'+esc(x.building.name)+' · '+esc(x.schedule.course)+' · '+esc(x.schedule.instructor)+'</span></div><div class="history-observations"><span>PC '+esc(label(c.pcInUse,{yes:"in use",no:"not used",unknown:"not checked"}))+'</span><span>HDMI '+esc(label(c.laptopHdmi,{yes:"connected",no:"not connected",unknown:"not checked"}))+'</span><span>Display '+esc(label(c.display,{normal:"normal",attention:"needs attention",damaged:"damaged",unknown:"not checked"}))+'</span></div><div class="history-person">'+esc(x.completer?.name||"Former account")+'</div><span class="status '+state+'">'+(state==="issue"?"Issue open":state==="resolved"?"Resolved":"Checked")+'</span><button class="button small subtle" data-action="history-view" data-id="'+x.id+'">View</button></div>'}
function activityPage(){
  let view=s.activityView||"team",tabs='<div class="activity-tabs" role="group" aria-label="Activity view"><button class="activity-tab'+(view==="team"?" selected":"")+'" type="button" data-action="activity-view" data-view="team" aria-pressed="'+(view==="team")+'">Team activity</button><button class="activity-tab'+(view==="checks"?" selected":"")+'" type="button" data-action="activity-view" data-view="checks" aria-pressed="'+(view==="checks")+'">Room check history</button></div>';
  if(view==="team")return heading("Activity","Review changes and checks recorded by the team.")+tabs+'<section class="panel activity-panel"><div class="panel-head"><div><h2 class="panel-title">Team activity</h2><span class="panel-sub">Latest shared changes from the team</span></div></div>'+listControls("activity","Search activity, details, or staff",[['newest','Newest first'],['oldest','Oldest first'],['action_asc','Action: A to Z'],['person_asc','Staff: A to Z']],[]) +activity(50,true)+'</section>';
  let state=s.lists.history,h=s.data.history||[],statusOfHistory=x=>x.issueStatus==="open"?"issue":x.issueStatus==="resolved"?"resolved":"checked";
  if(state.state!=="all")h=h.filter(x=>statusOfHistory(x)===state.state);
  if(state.search){let q=state.search.toLowerCase();h=h.filter(x=>[x.room.name,x.room.roomNumber,x.building.name,x.schedule.course,x.schedule.instructor,x.completer?.name,x.check?.notes].join(" ").toLowerCase().includes(q))}
  h=sortList(h,{date:(x,y)=>new Date(x.completedAt)-new Date(y.completedAt),room:(x,y)=>textCompare(x.room.roomNumber,y.room.roomNumber),building:(x,y)=>textCompare(x.building.name,y.building.name),instructor:(x,y)=>textCompare(x.schedule.instructor,y.schedule.instructor)},state.sort);
  let filters=[{key:"state",label:"Filter by check status",options:[["all","All statuses"],["issue","Issue open"],["resolved","Resolved"],["checked","Checked"]]}],sorts=[["newest","Completed: newest first"],["oldest","Completed: oldest first"],["room_asc","Room: low to high"],["building_asc","Building: A to Z"],["instructor_asc","Instructor: A to Z"]];
  return heading("Activity","Review changes and checks recorded by the team.")+tabs+'<section class="panel"><div class="panel-head"><div><h2 class="panel-title">Room check history</h2><span class="panel-sub">'+h.length+' records shown</span></div></div>'+listControls("history","Search rooms, buildings, or instructors",sorts,filters)+(h.length?'<div class="history-list">'+h.map(historyRow).join("")+'</div>':empty("No check history matches these filters","Adjust the filters or reset them to see more history."))+'<div class="panel-foot"><span>Check records remain available after the scheduled day.</span><span>'+h.length+' records</span></div></section>'
}
function dialog(title,desc,body,footer,wide){
  let d=$("#dialog"),wasOpen=d.open;
  d.className="dialog"+(wide?" wide":"");
  d.setAttribute("aria-labelledby","dialog-title");
  d.setAttribute("aria-describedby","dialog-description");
  d.setAttribute("closedby","any");
  if(!("closedBy" in d)){
    // Older WebViews deliver backdrop events to the dialog itself.
    const outside=e=>{
      const r=d.getBoundingClientRect();
      return e.target===d && (e.clientX<r.left||e.clientX>=r.right||e.clientY<r.top||e.clientY>=r.bottom);
    };
    let startedOutside=false;
    d.onpointerdown=e=>{startedOutside=e.button===0&&outside(e)};
    d.onclick=e=>{if(startedOutside&&outside(e))d.close();startedOutside=false};
  }
  d.innerHTML='<div class="dialog-head"><div><h2 id="dialog-title" class="dialog-title">'+esc(title)+'</h2><p id="dialog-description" class="dialog-description">'+esc(desc)+'</p></div><button class="icon-button" data-action="close" aria-label="Close">'+ico("close")+'</button></div><div class="dialog-body">'+body+'</div><div class="dialog-foot">'+footer+"</div>";
  d.addEventListener("close",()=>{d.querySelectorAll("form[data-pending=true]").forEach(releasePendingForm);if(s.refreshPending||s.loadedDate!==today())queueRefresh()},{once:true});
  if(!wasOpen){
    d.showModal();
    requestAnimationFrame(()=>{
      let danger=d.querySelector(".dialog-foot .button.delete");
      let target=danger?d.querySelector('.dialog-foot [data-action="close"]'):d.querySelector('.dialog-body form input:not([type="hidden"]):not([disabled]), .dialog-body form select:not([disabled]), .dialog-body form textarea:not([disabled])')||d.querySelector(".dialog-foot button:not([disabled])")||d.querySelector('.dialog-head [data-action="close"]');
      if(d.open)target?.focus({preventScroll:true});
    });
  }
}
function daysForm(){return'<div class="day-picker">'+DAYS.map((x,i)=>'<label class="day-check"><input type="checkbox" name="days" value="'+i+'"><span>'+x+"</span></label>").join("")+'<button class="button small subtle" type="button" data-action="schedule-days" data-days="1,3,5">Mon/Wed/Fri</button><button class="button small subtle" type="button" data-action="schedule-days" data-days="2,4">Tue/Thu</button></div>'}
function activeBuildings(){return s.data.buildings.filter(building=>!isArchivedRecord(building))}
function roomsForBuilding(buildingId){return s.data.rooms.filter(room=>room.buildingId===buildingId&&!isArchivedLocation(room))}
function roomPickerMarkup(id,buildingId,selectedRoomId,disabled){let room=s.data.rooms.find(item=>item.id===selectedRoomId),value=room?room.roomNumber+' · '+room.name+' · Floor '+(room.floor||'—'):'';return '<div class="room-combobox"><input class="text-input room-combobox-input" type="search" id="'+esc(id)+'-search" data-room-picker-input data-picker-id="'+esc(id)+'" data-building-id="'+esc(buildingId||'')+'" '+(id==='planner-room'?'data-planner-room="true"':'')+' role="combobox" aria-autocomplete="list" aria-expanded="false" aria-controls="'+esc(id)+'-options" placeholder="Type a room number or name" value="'+esc(value)+'" autocomplete="off" '+(disabled?'disabled':'')+'><input type="hidden" name="roomId" data-room-picker-value="'+esc(id)+'" value="'+esc(selectedRoomId||'')+'"><div class="room-suggestions" id="'+esc(id)+'-options" role="listbox" hidden></div></div>'}
function roomOptionsFor(input){let query=input.value.trim().toLowerCase();return roomsForBuilding(input.dataset.buildingId).filter(room=>!query||[room.roomNumber,room.name,room.floor].join(' ').toLowerCase().includes(query)).sort((a,b)=>textCompare(a.roomNumber,b.roomNumber))}
function renderRoomOptions(input){let picker=input.closest('.room-combobox'),list=picker?.querySelector('[role="listbox"]');if(!list)return;let rooms=roomOptionsFor(input),open=document.activeElement===input||input.getAttribute('aria-expanded')==='true';if(!open){list.hidden=true;input.setAttribute('aria-expanded','false');return}list.innerHTML=rooms.length?rooms.map((room,index)=>'<button class="room-suggestion" type="button" role="option" id="'+esc(input.dataset.pickerId)+'-option-'+index+'" aria-selected="false" data-room-option data-picker-id="'+esc(input.dataset.pickerId)+'" data-room-id="'+esc(room.id)+'"><strong>'+esc(room.roomNumber)+' · '+esc(room.name)+'</strong><span>Floor '+esc(room.floor||'—')+'</span></button>').join(''):'<div class="room-suggestion-empty" role="option" aria-disabled="true">No rooms match in this building.</div>';list.hidden=false;input.setAttribute('aria-expanded','true')}
function closeRoomOptions(input){let picker=input?.closest('.room-combobox'),list=picker?.querySelector('[role="listbox"]');if(list)list.hidden=true;if(input)input.setAttribute('aria-expanded','false')}
function chooseRoomOption(option){let pickerId=option.dataset.pickerId,input=app.querySelector('[data-picker-id="'+pickerId+'"][data-room-picker-input]'),hidden=app.querySelector('[data-room-picker-value="'+pickerId+'"]'),room=s.data.rooms.find(item=>item.id===option.dataset.roomId);if(!input||!hidden||!room)return;let label=room.roomNumber+' · '+room.name+' · Floor '+(room.floor||'—');input.value=label;hidden.value=room.id;closeRoomOptions(input);if(input.dataset.plannerRoom==='true'){s.schedulePlanner.roomId=room.id;s.schedulePlanner.roomQuery=label;render()}}
function clearRoomPicker(select){let picker=select.closest('form')?.querySelector('.room-combobox');if(!picker)return;let input=picker.querySelector('[data-room-picker-input]'),hidden=picker.querySelector('[data-room-picker-value]');input.dataset.buildingId=select.value;input.value='';hidden.value='';input.disabled=!select.value;closeRoomOptions(input)}
function weekTimes(rows){
  const start=Math.min(420,...rows.map(x=>Math.floor(minutesOf(x.startTime)/30)*30));
  const end=Math.max(1260,...rows.map(x=>Math.ceil(minutesOf(x.endTime)/30)*30));
  return Array.from({length:(end-start)/30},(_,i)=>start+i*30);
}
function timetableGrid(schedules,roomLabel){
  const times=weekTimes(schedules);
  // Include exact boundaries for classes that start or end between half hours.
  const ticks=new Set([...times,Math.min(1440,times.at(-1)+30)]);
  for(const item of schedules){
    ticks.add(minutesOf(item.startTime));
    ticks.add(minutesOf(item.endTime));
  }
  const edges=[...ticks].sort((a,b)=>a-b);
  function range(a,b){
    const from=fmtTime(gridTime(a)),to=fmtTime(gridTime(b%1440));
    return (from.slice(-2)===to.slice(-2)?from.slice(0,-3):from)+"–"+to;
  }
  const rows=edges.slice(0,-1).map((start,i)=>'<tr><th scope="row">'+range(start,edges[i+1])+'</th>');
  for(const day of weekOrder){
    const classes=schedules.filter(x=>x.days.includes(day));
    const slots=edges.map(time=>classes.filter(x=>minutesOf(x.startTime)<=time&&time<minutesOf(x.endTime)));
    for(let i=0;i<rows.length;){
      const entries=slots[i];
      if(!entries.length){rows[i++]+='<td></td>';continue}
      let end=i+1;
      while(end<rows.length&&slots[end].length===entries.length&&entries.every((x,k)=>slots[end][k]===x))end++;
      rows[i]+='<td class="occupied'+(edges[end]-edges[i]<=60?' compact':'')+'" rowspan="'+(end-i)+'">'+entries.map(x=>
        '<div class="timetable-class"><strong>'+esc(x.course)+'</strong>'+
        (x.section?'<span>'+esc(x.section)+'</span>':'')+'<span>'+esc(x.instructor)+'</span>'+
        '<small>'+esc(range(minutesOf(x.startTime),minutesOf(x.endTime)))+'</small></div>').join("")+'</td>';
      i=end;
    }
  }
  return '<p class="timetable-scroll-hint form-hint">Scroll across to see all seven days.</p><div class="timetable-scroll" tabindex="0" role="region" aria-label="Weekly timetable"><table class="timetable-grid" aria-label="'+
    esc(roomLabel)+' weekly timetable"><thead><tr><th scope="col">Time</th>'+
    weekOrder.map(day=>'<th scope="col">'+DAYS[day]+'</th>').join("")+'</tr></thead><tbody>'+rows.join("</tr>")+'</tr></tbody></table></div>';
}
// Keep the original row references so only changed recurring schedules are replaced.
const roomDrafts = new Map();
let gridPlan, gridClip, gridBrush, gridSelection, gridSaving = false;
const weekOrder = [1,2,3,4,5,6,0];
const minutesOf = time => Number(time.slice(0,2))*60 + Number(time.slice(3,5));
const gridTime = n => String(Math.floor(n/60)).padStart(2,"0")+":"+String(n%60).padStart(2,"0");
function planChanges(plan) {
  return {
    removed:plan.base.filter(x=>!plan.rows.includes(x)).map(({id,revision,updatedAt})=>({id,revision,updatedAt})),
    schedules:plan.rows.filter(x=>!plan.base.includes(x))
  };
}
function redrawGrid(){
  const scroller=$("#week-scroll"), top=scroller?.scrollTop, left=scroller?.scrollLeft;
  render();
  const next=$("#week-scroll");
  if(next && scroller){next.scrollTop=top;next.scrollLeft=left}
}
function stageGrid(index,day,additions){
  const plan=gridPlan;
  const original=plan.rows[index], next=additions[0];
  if(original && additions.length===1 && next.days.length===1 && next.days[0]===day &&
     ["course","section","instructor","startTime","endTime"].every(key=>original[key]===next[key]))return "";
  const rows=plan.rows.flatMap((row,i)=>{
    if(i!==index)return [row];
    const days=row.days.filter(d=>d!==day);
    return days.length?[{...row,days}]:[];
  });
  for(const row of additions){
    if(row.endTime<=row.startTime||row.endTime>"23:59")return "Choose an end time later on the same day.";
    const clash=rows.find(x=>x.startTime<row.endTime && x.endTime>row.startTime && row.days.some(d=>x.days.includes(d)));
    if(clash)return DAYS[row.days.find(d=>clash.days.includes(d))]+" overlaps "+clash.course+" at "+fmtTime(clash.startTime)+".";
    rows.push(row);
  }
  if(rows.filter(x=>!plan.base.includes(x)).length>100)return "Save this batch before adding more classes.";
  // Each change builds fresh rows. Undo must never modify the saved recurrence.
  console.assert(rows.every(row=>row.days.length && row.startTime<row.endTime),"Invalid planner draft");
  plan.undo.push(plan.rows);
  plan.rows=rows;
  roomDrafts.set(plan.roomId,plan);
  gridSelection=null;
  return "";
}
function placeGrid(index,day,rows){
  const error=stageGrid(index,day,rows);
  if(error)return toast("Cannot place class",error,"error");
  redrawGrid();
}
async function saveGrid(){
  const plan=gridPlan;
  if(gridSaving||!plan.undo.length)return;
  const changes=planChanges(plan);
  gridSaving=true;
  redrawGrid();
  try{
    if(changes.removed.length||changes.schedules.length)
      await api("/api/schedules/bulk",{method:"POST",body:JSON.stringify({roomId:plan.roomId,...changes})});
    roomDrafts.delete(plan.roomId);
    gridSelection=null;
  }catch(err){
    gridSaving=false;
    redrawGrid();
    return toast("Draft kept",err.message,"error");
  }
  try{await load();toast("Room plan saved")}
  catch(err){toast("Saved • refresh the timetable",err.message,"error")}
  finally{gridSaving=false;redrawGrid()}
}
function editableWeek(room,rooms,schedules){
  const plan=roomDrafts.get(room.id)||{roomId:room.id,base:schedules,rows:schedules,undo:[]};
  if(gridPlan!==plan)gridSelection=null;
  gridPlan=plan;
  const pos=rooms.indexOf(room), dirty=plan.undo.length;
  const button=(cmd,label,disabled=false,style="")=>'<button type="button" class="button small '+style+'" data-grid="'+cmd+'" '+(disabled?"disabled":"")+'>'+esc(label)+'</button>';
  const times=weekTimes(plan.rows), start=times[0];
  const selected=gridSelection?.roomId===room.id?gridSelection:null;
  const columns=weekOrder.map(day=>{
    const cells=times.map(t=>'<button type="button" class="week-cell" data-minute="'+t+'" aria-label="'+DAYS[day]+' '+fmtTime(gridTime(t))+'"></button>').join("");
    const blocks=plan.rows.map((row,i)=>{
      if(!row.days.includes(day))return "";
      const a=minutesOf(row.startTime), b=minutesOf(row.endTime);
      const label=[row.course,row.section,row.instructor,fmtTime(row.startTime)+" – "+fmtTime(row.endTime)];
      return '<button type="button" data-block="'+i+'" title="'+esc(label.join(" · "))+'" class="week-block'+(plan.base.includes(row)?"":" draft")+(selected?.index===i&&selected.day===day?" chosen":"")+'" style="top:'+ (a-start)+'px;height:'+(b-a)+'px">'+
        '<strong>'+esc(label[0]+" "+label[1])+'</strong><span>'+esc(label[3])+'</span><span>'+esc(label[2])+'</span><i data-resize title="Drag to resize"></i></button>';
    }).join("");
    return '<div class="week-column" data-weekday="'+day+'">'+cells+blocks+'</div>';
  }).join("");
  return '<section class="panel week-editor" '+(gridSaving?'inert':'')+'><div class="week-actions">'+
    button("prev","‹ Previous",!pos)+'<span>'+(pos+1)+' of '+rooms.length+'</span>'+button("next","Next ›",pos===rooms.length-1)+
    '<span class="week-count" role="status">'+plan.rows.reduce((n,x)=>n+x.days.length,0)+' classes · '+
      (dirty?'<strong>Unsaved changes</strong>':'Saved')+
      (roomDrafts.size>Number(!!dirty)?' · '+roomDrafts.size+(roomDrafts.size===1?' room':' rooms')+' with drafts':'')+'</span>'+
    button("undo","Undo",!dirty)+button("discard","Discard",!dirty)+button("save",gridSaving?"Saving…":"Save changes",!dirty,"primary")+'</div>'+
    '<div class="week-actions">'+button("new","＋ Add class")+button("paint",gridBrush?"Stop painting":"Paint mode",false,gridBrush?"primary":"")+
    (gridBrush?button("brush",gridBrush.course+" · "+gridBrush.section+" · "+gridBrush.duration+" min"):
      gridClip?button("paste","Paste "+gridClip.course+"…"):"")+
    '<span class="form-hint">'+(gridBrush?"Click free times to place. Esc stops painting.":gridClip?"Click a free time to paste. Esc clears the copy.":"Drag across days and times to add. Drag a class to move it or its lower edge to resize.")+'</span></div>'+
    '<div id="week-scroll" tabindex="0" aria-label="Weekly schedule editor"><div class="week-layout"><div class="week-head"><span>Time</span>'+weekOrder.map(d=>'<span>'+DAYS[d]+'</span>').join("")+'</div>'+
    '<div class="week-hours">'+times.map(t=>'<span>'+fmtTime(gridTime(t))+'</span>').join("")+'</div>'+columns+'</div></div></section>';
}
function gridForm({index=-1,day=1,days=[day],start=480,end=start+60,source=gridPlan.rows[index],paint=false}={}){
  const editing=index>=0, room=s.data.rooms.find(x=>x.id===gridPlan.roomId);
  const field=(name,label,value,type="text",extra="")=>'<label class="form-field"><span class="form-label">'+label+'</span><input class="text-input" type="'+type+'" name="'+name+'" value="'+esc(value)+'" '+extra+'></label>';
  const text=(name,label)=>field(name,label,source?.[name],"text",'required list="planner-'+name+'-suggestions"');
  const section=(name,label)=>field(name,label,source?.section,"text",'list="planner-section-suggestions"');
  const duration=source?.duration|| (source?minutesOf(source.endTime)-minutesOf(source.startTime):end-start);
  const choices=weekOrder.map(d=>'<label><input type="checkbox" value="'+d+'" name="days" '+(days.includes(d)?"checked":"")+'>'+DAYS[d]+'</label>').join("");
  const action=(cmd,label)=>'<button class="button small" type="button" data-entry="'+cmd+'">'+label+'</button>';
  const recent=paint?[...new Map([...s.data.schedules,...gridPlan.rows].filter(x=>!isArchivedRecord(x)).sort((a,b)=>textCompare(a.updatedAt,b.updatedAt)).map(x=>[JSON.stringify([x.course,x.instructor]),x])).values()].slice(-8).reverse():[];
  const presets=recent.length?'<label class="form-field"><span class="form-label">Recent classes</span><select class="select form-control" name="recent"><option value="">Choose a class…</option>'+recent.map((x,i)=>'<option value="'+i+'">'+esc(x.course+" · "+x.instructor)+'</option>').join("")+'</select></label>':"";
  const body='<form id="grid-entry">'+plannerSuggestions()+presets+text("course","Course or class")+text("instructor","Instructor")+
    '<div id="week-suggest" class="week-inline"></div>'+
    (paint?field("duration","Duration in minutes",duration,"number",'required min="1" max="1439"')+section("section","Section"):
      '<div class="week-pair">'+field("startTime","Start",gridTime(start),"time","required")+field("endTime","End",gridTime(Math.min(1439,editing?end:start+duration)),"time","required")+'</div>'+
      '<div class="week-inline">'+choices+'</div><label id="shared-toggle"><input type="checkbox" name="shared"> Same section for all days</label>'+
      '<div id="week-sections">'+weekOrder.map(d=>section("section"+d,DAYS[d])).join("")+'</div>')+
    '<span class="week-error" role="alert"></span></form>';
  dialog(paint?"Paint classes":editing?"Edit "+DAYS[day]+" class":"Add classes",room.roomNumber+" · "+room.name+(editing?" · Only this weekday changes.":" · Weekly schedule"),body,
    (editing?'<div class="week-class-actions">'+action("copy","Copy")+action("duplicate","Duplicate")+action("delete","Delete")+'</div>':"")+
    '<button class="button" data-action="close">Cancel</button><button class="button primary" id="entry-submit" form="grid-entry"></button>');
  const modal=$("#dialog"), form=$("#grid-entry"), f=form.elements;
  modal.classList.add("week-drawer");
  const chosen=()=>[...form.querySelectorAll('[name=days]:checked')].map(x=>+x.value);
  function sync(){
    const ds=chosen();
    if(!paint){
      $("#shared-toggle").hidden=ds.length<2;
      for(const d of weekOrder){
        const input=f["section"+d];
        input.parentElement.hidden=!ds.includes(d)||(f.shared.checked&&ds[0]!==d);
        input.parentElement.firstChild.textContent=f.shared.checked&&ds.length>1?"All days":DAYS[d];
      }
    }
    $("#entry-submit").textContent=paint?"Start painting":editing?"Apply changes":"Add "+ds.length+(ds.length===1?" class":" classes")+" to draft";
  }
  function suggest(){
    const matches=[...gridPlan.rows,...s.data.schedules].filter(x=>x.course.toLowerCase()===f.course.value.trim().toLowerCase());
    const buttons=new Map();
    for(const x of matches){
      const n=minutesOf(x.endTime)-minutesOf(x.startTime);
      buttons.set(x.instructor+" · "+n+" min",()=>{
        f.instructor.value=x.instructor;
        if(paint)f.duration.value=n;
        else f.endTime.value=gridTime(Math.min(1439,minutesOf(f.startTime.value||"08:00")+n));
      });
    }
    const box=$("#week-suggest");
    box.replaceChildren();
    for(const [label,apply] of [...buttons].slice(0,5)){
      const b=document.createElement("button");
      b.type="button";b.className="button small";b.textContent=label;b.onclick=apply;box.append(b);
    }
    if(matches.length){
      const values=[...new Set(matches.map(x=>x.section).filter(Boolean))];
      if(values.length)box.append("Previous sections · "+values.join(", "));
    }
  }
  if(f.recent)f.recent.onchange=()=>{
    const x=recent[f.recent.value];
    if(!x)return;
    f.course.value=x.course;f.instructor.value=x.instructor;f.section.value=x.section||"";
    f.duration.value=minutesOf(x.endTime)-minutesOf(x.startTime);
    suggest();
  };
  f.course.oninput=suggest;
  form.onchange=sync;
  sync();suggest();
  modal.querySelectorAll("[data-entry]").forEach(button=>button.onclick=()=>{
    modal.close();
    gridCommand(button.dataset.entry);
  });
  form.onsubmit=e=>{
    e.preventDefault();
    const details={course:f.course.value.trim(),instructor:f.instructor.value.trim()};
    const fail=message=>form.querySelector(".week-error").textContent=message;
    if(!details.course||!details.instructor)return fail("Enter a course and instructor.");
    if(paint){
      gridBrush={...details,section:f.section.value.trim(),duration:+f.duration.value};
      gridClip=null;
    }else{
      const ds=chosen(), groups=new Map();
      if(!ds.length)return fail("Select at least one day.");
      if(ds.length>1&&!f.shared.checked&&ds.some(d=>!f["section"+d].value.trim()))return fail("Enter each section or choose Same section for all days.");
      for(const d of ds){
        const section=f["section"+(f.shared.checked?ds[0]:d)].value.trim();
        if(!groups.has(section))groups.set(section,[]);
        groups.get(section).push(d);
      }
      const rows=[...groups].map(([section,days])=>({...details,section,days,startTime:f.startTime.value,endTime:f.endTime.value,effectiveEnd:editing?source.effectiveEnd:null}));
      const error=stageGrid(index,day,rows);
      if(error)return fail(error);
      gridClip=null;
    }
    modal.close();redrawGrid();
  };
}
function gridCommand(cmd){
  if(gridSaving)return;
  const plan=gridPlan, sel=gridSelection?.roomId===plan.roomId?gridSelection:null;
  const source=sel&&plan.rows[sel.index];
  if(cmd==="save")return saveGrid();
  if(cmd==="prev"||cmd==="next"){
    const picker=$('[data-timetable="roomId"]');
    picker.selectedIndex+=cmd==="prev"?-1:1;
    s.timetable.roomId=picker.value;
    gridSelection=null;
  }
  if(cmd==="undo"&&plan.undo.length){
    plan.rows=plan.undo.pop();
    if(!plan.undo.length)roomDrafts.delete(plan.roomId);
    gridSelection=null;
  }
  if(cmd==="discard"&&confirm("Discard all unsaved changes for this room?")){
    roomDrafts.delete(plan.roomId);gridSelection=null;
  }
  if(cmd==="new")return gridForm();
  if(cmd==="brush"||cmd==="paint"&&!gridBrush)return gridForm({paint:true,source:gridBrush||gridClip||source});
  if(cmd==="paint"||cmd==="clear"){gridBrush=gridClip=gridSelection=null}
  if(cmd==="delete"&&source)return placeGrid(sel.index,sel.day,[]);
  if(cmd==="copy"&&source){gridClip=source;gridBrush=null}
  if(cmd==="duplicate"&&source){
    const next=weekOrder[(weekOrder.indexOf(sel.day)+1)%7];
    return gridForm({source,day:next,start:minutesOf(source.startTime)});
  }
  if(cmd==="paste"&&gridClip)return gridForm({source:gridClip,day:sel?.day,start:sel?.minute??480});
  redrawGrid();
}
function bindWeek(editor){
  const plan=gridPlan;
  let dragged=false;
  function select(target){
    const day=+target.closest("[data-weekday]").dataset.weekday;
    gridSelection={roomId:plan.roomId,day,index:Number(target.dataset.block),minute:Number(target.dataset.minute)};
    return gridSelection;
  }
  editor.onfocusin=e=>{if(e.target.matches(".week-cell,.week-block"))select(e.target)};
  editor.onclick=e=>{
    const cmd=e.target.closest("[data-grid]")?.dataset.grid;
    if(cmd)return gridCommand(cmd);
    const target=e.target.closest(".week-cell,.week-block");
    if(!target||dragged&&e.detail||gridSaving)return;
    const {index,day,minute}=select(target), item=plan.rows[index];
    if(item)return gridForm({index,day,start:minutesOf(item.startTime),end:minutesOf(item.endTime)});
    const copy=gridBrush||gridClip;
    if(!copy)return gridForm({day,start:minute});
    const duration=copy.duration||minutesOf(copy.endTime)-minutesOf(copy.startTime);
    const {course,instructor,section}=copy;
    const error=stageGrid(-1,day,[{course,instructor,section,days:[day],startTime:gridTime(minute),endTime:gridTime(minute+duration)}]);
    if(error)return toast("Cannot place class",error,"error");
    gridClip=null;redrawGrid();
  };
  editor.onpointerdown=e=>{
    dragged=false;
    const target=e.target.closest(".week-cell,.week-block");
    if(gridSaving||!target||e.button!==0||e.pointerType==="touch")return;
    const {index,day,minute}=select(target), item=plan.rows[index], resize=e.target.hasAttribute("data-resize");
    const cols=[...editor.querySelectorAll(".week-column")], from=weekOrder.indexOf(day);
    const first=+cols[0].firstChild.dataset.minute;
    const origin=item?minutesOf(item.startTime):minute;
    let result;
    target.setPointerCapture(e.pointerId);
    target.onpointermove=move=>{
      if(!dragged&&Math.hypot(move.clientX-e.clientX,move.clientY-e.clientY)<5)return;
      dragged=true;
      const to=cols.findIndex(col=>{const r=col.getBoundingClientRect();return move.clientX>=r.left&&move.clientX<r.right});
      const y=move.clientY-cols[0].getBoundingClientRect().top;
      editor.querySelectorAll(".week-mark").forEach(x=>x.remove());
      result=null;
      if(to<0||y<0||y>cols[0].offsetHeight)return;

      const start=item?resize?origin:origin+Math.round((move.clientY-e.clientY)/30)*30:Math.min(origin,first+Math.round(y/30)*30);
      const boundary=first+Math.round(y/30)*30;
      const end=item?resize?boundary:start+minutesOf(item.endTime)-origin:Math.max(origin+30,boundary);
      if(start<0||end<=start||end>1440)return;
      const days=item?[resize?day:weekOrder[to]]:weekOrder.slice(Math.min(from,to),Math.max(from,to)+1);
      result={days,start,end:Math.min(1439,end)};
      for(const d of days){
        const mark=document.createElement("div");
        mark.className="week-mark";mark.style.top=(start-first)+"px";mark.style.height=(end-start)+"px";
        mark.textContent=gridTime(start)+"–"+gridTime(result.end);
        cols[weekOrder.indexOf(d)].append(mark);
      }
    };
    target.onpointerup=up=>{
      target.onpointermove=null;
      editor.querySelectorAll(".week-mark").forEach(x=>x.remove());
      if(!result||!editor.isConnected||up.type==="pointercancel")return;
      if(!item)return gridForm(result);
      placeGrid(index,day,[{...item,days:result.days,startTime:gridTime(result.start),endTime:gridTime(result.end)}]);
    };
    target.onpointercancel=target.onpointerup;
  };
  document.onkeydown=e=>{
    if(!editor.isConnected||$("#dialog")?.open||gridSaving)return;
    if(e.target.matches("input,select,textarea")||e.repeat)return;
    const cmd=e.ctrlKey||e.metaKey?({c:"copy",v:"paste",d:"duplicate",z:"undo"})[e.key.toLowerCase()]:
      ({Delete:"delete",Escape:"clear"})[e.key];
    if(!cmd||e.target.closest?.("[contenteditable]"))return;
    if(["copy","duplicate","delete"].includes(cmd)&&!e.target.matches(".week-block"))return;
    if(["copy","duplicate","delete"].includes(cmd)&&!plan.rows[gridSelection?.index])return;
    if(cmd==="paste"&&!gridClip)return;
    e.preventDefault();
    if(cmd==="paste"&&e.target.matches(".week-cell"))return e.target.click();
    gridCommand(cmd);
  };
}
window.addEventListener("beforeunload",e=>{
  if(roomDrafts.size||s.schedulePlanner.drafts.length){e.preventDefault();e.returnValue=""}
});

function timetablePage(){
  const selected=s.timetable, buildings=activeBuildings().filter(building=>roomsForBuilding(building.id).length);
  const admin=s.user.role==="admin";
  const head=admin?heading("Schedule planner","Choose a room and place recurring classes. Save each room when ready.",'<button class="button" data-action="schedule-planner">Form entry</button>'):heading("Room timetable","View the full week for a room.","");
  if(!buildings.length)return head+'<section class="panel">'+empty("No rooms available","Add an active room to see a timetable.")+"</section>";
  if(!buildings.some(item=>item.id===selected.buildingId))selected.buildingId=buildings[0].id;
  const rooms=roomsForBuilding(selected.buildingId).sort((a,b)=>textCompare(a.roomNumber,b.roomNumber));
  const room=rooms.find(item=>item.id===selected.roomId)||rooms[0];
  selected.roomId=room.id;
  const option=(id,label,current)=>'<option value="'+esc(id)+'"'+(id===current?" selected":"")+'>'+esc(label)+'</option>';
  const roomLabel=room.roomNumber+" · "+room.name, date=today();
  const schedules=s.data.schedules.filter(item=>item.roomId===room.id&&!isArchivedRecord(item)&&
    (!item.effectiveStart||item.effectiveStart<=date)&&(!item.effectiveEnd||item.effectiveEnd>=date));
  const filters='<section class="panel planner-selection"><div><h2 class="panel-title">'+esc(roomLabel)+
    '</h2><p class="panel-sub">Active recurring classes</p></div><div class="planner-selection-fields">'+
    '<label class="form-field"><span class="form-label" id="timetable-building-label">Building</span><select class="select form-control" aria-labelledby="timetable-building-label" data-timetable="buildingId">'+
    buildings.map(item=>option(item.id,item.name,selected.buildingId)).join("")+'</select></label>'+
    '<label class="form-field"><span class="form-label" id="timetable-room-label">Room</span><select class="select form-control" aria-labelledby="timetable-room-label" data-timetable="roomId">'+
    rooms.map(item=>option(item.id,item.roomNumber+" · "+item.name,room.id)).join("")+'</select></label></div></section>';
  if(admin)return head+filters+editableWeek(room,rooms,schedules);
  return head+filters+'<section class="panel">'+(schedules.length?timetableGrid(schedules,roomLabel):
    empty("No classes scheduled","Choose another room to view its timetable."))+"</section>";
}
function plannerDraft(){return{instructor:'',course:'',startTime:'',endTime:'',sections:[{section:'',days:[]}]}}
function plannerScheduleCount(){return s.schedulePlanner.drafts.reduce((count,draft)=>count+draft.sections.length,0)}
function openSchedulePlanner(){let buildings=activeBuildings(),planner=s.schedulePlanner;
  if(s.page==="timetable"&&!planner.drafts.length){
    const room=s.data.rooms.find(item=>item.id===s.timetable.roomId);
    if(room)Object.assign(planner,{buildingId:room.buildingId,roomId:room.id,roomQuery:room.roomNumber+" · "+room.name+" · Floor "+(room.floor||"1")});
  }
  if(!buildings.some(item=>item.id===planner.buildingId)){planner.buildingId=buildings[0]?.id||'';planner.roomId='';planner.roomQuery='';planner.drafts=[]}s.page='schedule-planner';render()}
function plannerWeekMarkup(roomId){
  const actions=item=>{
    if(s.data.demo)return '';
    const label=' schedule for '+(item.course||'untitled course')+' at '+fmtTime(item.startTime);
    return '<div class="record-actions">'+recordButton('edit-schedule','schedules',item.id,'Edit'+label,'edit')+
      recordButton('record-delete','schedules',item.id,'Delete'+label,'trash')+'</div>';
  };
  let schedules=s.data.schedules.filter(item=>item.roomId===roomId&&!item.archived).sort((a,b)=>a.startTime.localeCompare(b.startTime)),daySlots=day=>schedules.filter(item=>(item.days||[]).includes(day)),slot=item=>'<article class="planner-slot'+(item.active===false?' paused':'')+'"><strong>'+esc(fmtTime(item.startTime)+'–'+fmtTime(item.endTime))+'</strong><span>'+esc(item.course||'Untitled course')+(item.section?' · '+esc(item.section):'')+'</span><small>'+esc(item.instructor||'Instructor not set')+'</small><em>'+(item.active===false?'Paused':'Active')+'</em>'+actions(item)+'</article>',desktop='<div class="planner-week-grid">'+DAYS.map((day,index)=>'<section class="planner-day-column"><h3>'+day+'</h3>'+(daySlots(index).length?daySlots(index).map(slot).join(''):'<p class="planner-day-empty">No classes</p>')+'</section>').join('')+'</div>',mobileDays='<div class="planner-mobile-tabs" role="group" aria-label="Choose a weekday">'+DAYS.map((day,index)=>'<button type="button" class="planner-day-tab'+(s.schedulePlanner.activeDay===index?' selected':'')+'" data-action="planner-day" data-day="'+index+'" aria-pressed="'+(s.schedulePlanner.activeDay===index)+'">'+day+'</button>').join('')+'</div>',mobileSlots=daySlots(s.schedulePlanner.activeDay);return '<div class="planner-schedule-view"><div class="planner-week-desktop">'+desktop+'</div><div class="planner-week-mobile">'+mobileDays+(mobileSlots.length?'<div class="planner-mobile-slots">'+mobileSlots.map(slot).join('')+'</div>':'<p class="planner-day-empty">No classes scheduled for '+DAYS[s.schedulePlanner.activeDay]+'.</p>')+'</div></div>'}
function plannerSuggestions(){
  return ['instructor','course','section'].map(field=>{
    const values=new Map();
    for(const schedule of s.data.schedules){
      const value=schedule[field]?.trim();
      if(value&&!values.has(value.toLowerCase()))values.set(value.toLowerCase(),value);
    }
    return '<datalist id="planner-'+field+'-suggestions">'+[...values.values()].sort(textCompare)
      .map(value=>'<option value="'+esc(value)+'"></option>').join('')+'</datalist>';
  }).join('');
}
function plannerDraftMarkup(draft,index){
  const fields=[["instructor","Instructor","text","Prof. Ana Reyes"],["course","Course or class","text","Network Administration"],["startTime","Start time","time",""],["endTime","End time","time",""]];
  const fieldAttrs=key=>' data-planner-index="'+index+'" data-planner-field="'+key+'"';
  const shared=fields.map(([key,label,type,placeholder])=>'<label class="form-field"><span class="form-label">'+label+
    '</span><input class="text-input" type="'+type+'"'+(type==="text"?' placeholder="'+placeholder+'" list="planner-'+key+'-suggestions"':"")+
    ' value="'+esc(draft[key])+'" required'+fieldAttrs(key)+'></label>').join("");
  const multiple=draft.sections.length>1;
  const sections=draft.sections.map((item,sectionIndex)=>{
    const sectionAttrs=' data-planner-section="'+sectionIndex+'"';
    const actionAttrs=' data-index="'+index+'" data-section-index="'+sectionIndex+'"';
    const label="section "+(sectionIndex+1)+" of time slot "+(index+1);
    return '<div class="planner-section-row"><label class="form-field"><span class="form-label">Section'+(!multiple?" (optional)":"")+
      '</span><input class="text-input" list="planner-section-suggestions" placeholder="BSIT 3A" aria-label="Section '+(sectionIndex+1)+' of time slot '+(index+1)+'" value="'+esc(item.section)+'"'+
      (multiple?" required":"")+fieldAttrs("section")+sectionAttrs+'></label><div class="form-field"><span class="form-label">Repeats on</span><div class="day-picker" role="group" aria-label="Days for '+label+'">'+
      DAYS.map((day,dayIndex)=>'<label class="day-check"><input type="checkbox" value="'+dayIndex+'"'+(item.days.includes(dayIndex)?" checked":"")+
        fieldAttrs("days")+sectionAttrs+'><span>'+day+'</span></label>').join("")+
      [["1,3,5","Mon/Wed/Fri"],["2,4","Tue/Thu"]].map(([days,name])=>'<button class="button small subtle" type="button" data-action="planner-days"'+
        actionAttrs+' data-days="'+days+'">'+name+'</button>').join("")+
      '<button class="button small subtle" type="button" data-action="clear-planner-days"'+actionAttrs+' aria-label="Unselect all days for '+label+'">Unselect all</button></div></div>'+
      (multiple?'<button class="button small subtle planner-section-remove" type="button" data-action="remove-planner-section"'+actionAttrs+
        ' aria-label="Remove '+label+'">Remove section</button>':"")+'</div>';
  }).join("");
  return '<fieldset class="planner-draft"><legend>Time slot '+(index+1)+'</legend>'+
    (s.schedulePlanner.drafts.length>1?'<div class="planner-draft-head"><button class="button small subtle" type="button" data-action="remove-planner-slot" data-index="'+index+'">Remove time slot</button></div>':"")+
    '<div class="planner-draft-grid">'+shared+'</div><div class="planner-sections"><div class="planner-sections-header"><div><strong>Sections and days</strong>'+
    '<p class="form-hint">Each section uses the instructor, class, and time above.</p></div>'+
    '<button class="button small" type="button" data-action="add-planner-section" data-index="'+index+'">'+ico("plus")+'Add section</button></div>'+sections+'</div></fieldset>';
}
function schedulePlannerPage(){let planner=s.schedulePlanner,buildings=activeBuildings();if(!buildings.some(item=>item.id===planner.buildingId)){planner.buildingId=buildings[0]?.id||'';planner.roomId='';planner.roomQuery='';planner.drafts=[]}let buildingOptions=buildings.map(item=>'<option value="'+esc(item.id)+'" '+(item.id===planner.buildingId?'selected':'')+'>'+esc(item.name)+'</option>').join(''),room=s.data.rooms.find(item=>item.id===planner.roomId&&item.buildingId===planner.buildingId&&!isArchivedLocation(item)),locked=planner.drafts.length>0,selection='<section class="panel planner-selection"><div class="planner-selection-copy"><h2 class="panel-title">Choose a room</h2><p class="panel-sub">The weekly view and new time slots are tied to this room.</p></div><div class="planner-selection-fields"><label class="form-field"><span class="form-label">Building</span><select class="select form-control" data-planner-building '+(locked?'disabled':'')+'><option value="">Choose a building</option>'+buildingOptions+'</select></label><div class="form-field"><label class="form-label" for="planner-room-search">Room</label>'+roomPickerMarkup('planner-room',planner.buildingId,planner.roomId,!planner.buildingId||locked)+'</div></div>'+(locked?'<p class="form-hint planner-lock-hint">Save or cancel the draft to change the building or room.</p>':'')+'</section>',emptyRoom='<section class="panel planner-empty"><div class="empty-state"><strong>Select a room to view its weekly schedule</strong><span>Choose a building, then search by room number or room name.</span></div></section>',week=room?'<section class="panel planner-week-panel"><div class="panel-head"><div><h2 class="panel-title">'+esc(room.roomNumber)+' · '+esc(room.name)+'</h2><span class="panel-sub">Floor '+esc(room.floor||'—')+' · Existing recurring schedule</span></div><span class="planner-room-building">'+esc(buildings.find(item=>item.id===room.buildingId)?.name||'')+'</span></div>'+plannerWeekMarkup(room.id)+'</section>':'',draftSection=room?'<section class="panel planner-editor"><div class="planner-editor-head"><div><h2 class="panel-title">Add time slots</h2><p class="panel-sub">Set the instructor, class, and time once, then pick days for each section.</p></div><button class="button" type="button" data-action="add-planner-slot">'+ico('plus')+'Add time slot</button></div>'+(planner.drafts.length?'<form id="planner-form">'+plannerSuggestions()+planner.drafts.map(plannerDraftMarkup).join('')+'<div class="planner-form-foot"><span class="form-hint">Overlapping schedules for this room are blocked. The batch saves together.</span><div class="planner-form-actions"><button class="button" type="button" data-action="cancel-planner-draft">Cancel</button><button class="button primary" type="submit">Save '+plannerScheduleCount()+' schedule'+(plannerScheduleCount()===1?'':'s')+'</button></div></div></form>':'<div class="planner-no-drafts"><p>No new time slots yet.</p><span>Add one or more slots, then save them together.</span></div>')+'</section>':'';return heading('Room planner','View a room’s weekly schedule and add recurring class slots in one place.','<button class="button" type="button" data-action="schedule-list">Back to schedule list</button>')+selection+(room?week+draftSection:emptyRoom)}
function scheduleForm(roomId){let buildings=activeBuildings(),available=s.data.rooms.filter(r=>!isArchivedLocation(r));if(!available.length){toast('Add an active room first','Schedules need a room in an active, non-archived building.');s.page='rooms';return render()}let firstBuilding=available.find(room=>room.id===roomId)?.buildingId||available[0].buildingId,buildingOptions=buildings.map(item=>'<option value="'+esc(item.id)+'" '+(item.id===firstBuilding?'selected':'')+'>'+esc(item.name)+'</option>').join(''),body='<form id="schedule-form" class="form-grid">'+plannerSuggestions()+'<label class="form-field"><span class="form-label">Building</span><select class="select form-control" name="buildingId" data-room-building required><option value="">Choose a building</option>'+buildingOptions+'</select></label><div class="form-field"><label class="form-label" for="schedule-room-search">Room</label>'+roomPickerMarkup('schedule-room',firstBuilding,roomId||'',!firstBuilding)+'</div><label class="form-field"><span class="form-label">Instructor</span><input class="text-input" name="instructor" list="planner-instructor-suggestions" placeholder="Prof. Ana Reyes" required></label><label class="form-field"><span class="form-label">Course or class</span><input class="text-input" name="course" list="planner-course-suggestions" placeholder="Network Administration" required></label><label class="form-field"><span class="form-label">Section</span><input class="text-input" name="section" list="planner-section-suggestions" placeholder="BSIT 3A"></label><label class="form-field"><span class="form-label">Start time</span><input class="text-input" name="startTime" type="time" required></label><label class="form-field"><span class="form-label">End time</span><input class="text-input" name="endTime" type="time" required></label><div class="form-field" style="grid-column:1/-1"><span class="form-label">Repeats on</span>'+daysForm()+'<span class="form-hint">Overlapping room schedules are blocked.</span></div></form>';dialog('Add one class',roomId?'Add a recurring class for this room.':'Choose a room and enter the recurring class.',body,'<button class="button" data-action="close">Cancel</button><button class="button primary" form="schedule-form">Save schedule</button>');$('#schedule-form').onsubmit=async e=>{e.preventDefault();const form=e.currentTarget;let f=new FormData(form),roomId=f.get('roomId');if(!roomId)return showFormError(form,'Choose a room from the suggestions.');if(!f.getAll('days').length)return showFormError(form,'Choose at least one day.');try{await api('/api/schedules',{method:'POST',body:JSON.stringify({roomId,instructor:f.get('instructor'),course:f.get('course'),section:f.get('section'),startTime:f.get('startTime'),endTime:f.get('endTime'),days:f.getAll('days').map(Number)})});await finishDialogSave(form,'Schedule added','Handoff checks will use this schedule.')}catch(err){showFormError(form,err.message)}}}
function buildingForm(id){let item=id?s.data.buildings.find(x=>x.id===id):null;if(id&&!item)return toast("Building not found","Refresh the workspace and try again.","error");let body='<form id="building-form" class="form-grid"><label class="form-field"><span class="form-label">Building name</span><input class="text-input" name="name" value="'+esc(item?.name||'')+'" placeholder="Main Building" required></label><label class="form-field"><span class="form-label">Short code</span><input class="text-input" name="code" value="'+esc(item?.code||'')+'" placeholder="MAIN" maxlength="8" required></label><label class="form-field"><span class="form-label">Number of floors</span><input class="text-input" name="floors" type="number" min="1" value="'+esc(item?.floors||1)+'" required></label></form>';dialog(item?"Edit building":"Add building",item?"Update this building's name, short code, or floor count.":"Create a building to organize rooms and schedules.",body,'<button class="button" data-action="close">Cancel</button><button class="button primary" form="building-form">'+(item?"Save changes":"Add building")+'</button>');$("#building-form").onsubmit=async e=>{e.preventDefault();const form=e.currentTarget;try{await api(item?"/api/buildings/"+encodeURIComponent(item.id):"/api/buildings",{method:item?"PUT":"POST",body:JSON.stringify(Object.fromEntries(new FormData(form)))});await finishDialogSave(form,item?"Building updated":"Building added",item?"The new building details are saved.":"You can now add rooms and schedules.")}catch(err){showFormError(form,err.message)}}}


function expandRoomRanges(ranges,limit=250){let rooms=[],seen=new Set();for(let i=0;i<ranges.length;i++){let range=ranges[i],startText=String(range.start||"").trim(),endText=String(range.end||"").trim();if(!/^\d+$/.test(startText)||!/^\d+$/.test(endText))throw Error("Range "+(i+1)+": enter whole-number start and end values.");let start=Number(startText),end=Number(endText);if(!Number.isSafeInteger(start)||!Number.isSafeInteger(end)||start<0||end<start)throw Error("Range "+(i+1)+": the end number must be at least the start number.");if(rooms.length+end-start+1>limit)throw Error("Add no more than "+limit+" rooms at a time.");let name=String(range.name||"").trim(),prefix=String(range.prefix||"").trim(),floor=String(range.floor||"").trim();if(!name)throw Error("Range "+(i+1)+": enter a room name.");if(!/^\d+$/.test(floor)||Number(floor)<1)throw Error("Range "+(i+1)+": enter a floor number of 1 or higher.");let width=Math.max(startText.length,endText.length);for(let value=start;value<=end;value++){let number=String(value).padStart(width,"0"),roomNumber=(prefix?prefix+" ":"")+number,key=roomNumber.toLocaleLowerCase();if(seen.has(key))throw Error('Room number "'+roomNumber+'" appears more than once in the ranges.');seen.add(key);rooms.push({roomNumber,name:range.appendNumber?name+" "+number:name,floor})}}if(!rooms.length)throw Error("Add at least one room range.");return rooms}
function roomRangeRow(index,start,end,floor,maxFloors){return '<fieldset class="bulk-range-row"><legend>Range '+index+'</legend><button class="button small bulk-range-remove" type="button" data-remove-range aria-label="Remove range '+index+'">Remove</button><div class="bulk-range-grid"><label class="form-field"><span class="form-label">Start number</span><input class="text-input" name="start" inputmode="numeric" pattern="[0-9]+" value="'+esc(start)+'" required></label><label class="form-field"><span class="form-label">End number</span><input class="text-input" name="end" inputmode="numeric" pattern="[0-9]+" value="'+esc(end)+'" required></label><label class="form-field"><span class="form-label">Room number prefix</span><input class="text-input" name="prefix" value="" placeholder="Optional, e.g. SD"></label><label class="form-field"><span class="form-label">Room name</span><input class="text-input" name="name" value="Lecture Room" placeholder="Lecture Room or St. Padre Pio" required></label><label class="form-field bulk-floor-field"><span class="form-label">Floor</span><input class="text-input" name="floor" type="number" min="1" max="'+maxFloors+'" value="'+floor+'" required></label><label class="bulk-append-name"><input type="checkbox" name="appendNumber" checked><span>Append room number to the name</span></label></div></fieldset>'}
function roomForm(buildingId,roomId){let item=roomId?s.data.rooms.find(x=>x.id===roomId):null;if(roomId&&!item)return toast("Room not found","Refresh the workspace and try again.","error");let selectedBuilding=item?.buildingId||buildingId,buildings=s.data.buildings.filter(b=>!isArchivedRecord(b)||b.id===selectedBuilding),opts=buildings.map(b=>'<option value="'+b.id+'" '+(b.id===selectedBuilding?"selected":"")+'>'+esc(b.name)+(isArchivedRecord(b)?" · Archived":"")+'</option>').join("");if(!buildings.length){toast("Add an active building first","Rooms need an active building.");return}let bulkLink=item?"":'<div class="bulk-room-link form-field full"><span>Adding several rooms?</span><button class="button small" id="bulk-room-open" type="button">Bulk add rooms</button></div>',body='<form id="room-form" class="form-grid"><label class="form-field"><span class="form-label">Building</span><select class="select form-control" name="buildingId" required>'+opts+'</select></label><label class="form-field"><span class="form-label">Room number</span><input class="text-input" name="roomNumber" value="'+esc(item?.roomNumber||'')+'" placeholder="204" required></label><label class="form-field"><span class="form-label">Room name</span><input class="text-input" name="name" value="'+esc(item?.name||'')+'" placeholder="Lecture Room 204" required></label><label class="form-field"><span class="form-label">Floor</span><input class="text-input" name="floor" value="'+esc(item?.floor||'1')+'" required></label><label class="form-field full"><span class="form-label">Equipment</span><input class="text-input" name="equipment" value="'+esc((item?.equipment||[]).join(", "))+'" placeholder="PC, Monitor, HDMI"><span class="form-hint">Separate equipment names with commas.</span></label>'+bulkLink+'</form>';dialog(item?"Edit room":"Add room",item?"Update this room's location and equipment.":"Add a classroom or lab to a building.",body,'<button class="button" data-action="close">Cancel</button><button class="button primary" form="room-form">'+(item?"Save changes":"Add room")+'</button>');let openBulk=$("#bulk-room-open");if(openBulk)openBulk.onclick=()=>{let id=$("#room-form [name=buildingId]").value,node=$("#dialog");node.addEventListener("close",()=>bulkRoomForm(id),{once:true});node.close()};$("#room-form").onsubmit=async e=>{e.preventDefault();const form=e.currentTarget;try{await api(item?"/api/rooms/"+encodeURIComponent(item.id):"/api/rooms",{method:item?"PUT":"POST",body:JSON.stringify(Object.fromEntries(new FormData(form)))});await finishDialogSave(form,item?"Room updated":"Room added",item?"Room details and equipment are saved.":"The room is ready for schedules.")}catch(err){showFormError(form,err.message)}}}
function bulkRoomForm(buildingId){let buildings=s.data.buildings.filter(b=>!isArchivedRecord(b)),selected=buildings.find(b=>b.id===buildingId)||buildings[0];if(!selected){toast("Add an active building first","Rooms need an active building.");return}let floors=Math.max(1,Number(selected.floors)||1),opts=buildings.map(b=>'<option value="'+esc(b.id)+'" '+(b.id===selected.id?"selected":"")+'>'+esc(b.name)+'</option>').join(""),firstFloor=Math.min(2,floors),secondFloor=Math.min(3,floors),equipment='<label class="form-field"><span class="form-label">Equipment for every room</span><input class="text-input" name="equipment" placeholder="PC, Monitor, HDMI"><span class="form-hint">Separate equipment names with commas.</span></label>',body='<form id="bulk-room-form"><div class="form-grid bulk-room-settings"><label class="form-field"><span class="form-label">Building</span><select class="select form-control" name="buildingId" required>'+opts+'</select></label>'+equipment+'</div><div class="bulk-room-link"><span>Only adding one room?</span><button class="button small" id="single-room-open" type="button">Add one room</button></div><div class="bulk-range-heading"><div><h3>Room ranges</h3><p>Each range has its own floor, number prefix, and room name.</p></div><button class="button small" id="bulk-add-range" type="button">'+ico("plus",14)+'Add range</button></div><div id="bulk-room-ranges" class="bulk-room-ranges">'+roomRangeRow(1,"201","204",firstFloor,floors)+roomRangeRow(2,"301","304",secondFloor,floors)+'</div><div id="bulk-room-preview" class="bulk-room-preview" aria-live="polite"></div><div class="form-hint bulk-room-hint">Use a prefix such as SD to create SD 201. Turn off “Append room number” for a fixed name such as St. Padre Pio.</div></form>';dialog("Bulk add rooms","Create room ranges for a building and assign a floor to each range.",body,'<button class="button" data-action="close">Cancel</button><button class="button primary" id="bulk-room-submit" form="bulk-room-form">Add rooms</button>',true);let form=$("#bulk-room-form"),rangeList=$("#bulk-room-ranges"),preview=$("#bulk-room-preview");function readRanges(){return [...rangeList.querySelectorAll(".bulk-range-row")].map(row=>({start:row.querySelector('[name="start"]').value,end:row.querySelector('[name="end"]').value,prefix:row.querySelector('[name="prefix"]').value,name:row.querySelector('[name="name"]').value,floor:row.querySelector('[name="floor"]').value,appendNumber:row.querySelector('[name="appendNumber"]').checked}))}function updatePreview(){try{let rooms=expandRoomRanges(readRanges()),buildingId=form.querySelector('[name="buildingId"]').value,building=buildings.find(item=>item.id===buildingId),maxFloors=Number(building?.floors)||0,existing=new Set(s.data.rooms.filter(room=>room.buildingId===buildingId).map(room=>String(room.roomNumber).trim().toLowerCase())),duplicate=rooms.find(room=>existing.has(room.roomNumber.toLowerCase())),invalidFloor=maxFloors&&rooms.find(room=>Number(room.floor)>maxFloors),shown=rooms.slice(0,8),warning=duplicate?'Room number "'+duplicate.roomNumber+'" already exists in this building.':invalidFloor?'Floor '+invalidFloor.floor+' exceeds the '+maxFloors+' floors in this building.':"";preview.innerHTML=(warning?'<span class="bulk-preview-error">'+esc(warning)+'</span>':'<strong>'+rooms.length+' rooms ready</strong>')+'<ul>'+shown.map(room=>'<li><span>'+esc(room.roomNumber)+'</span><span>'+esc(room.name)+'</span><span>Floor '+esc(room.floor)+'</span></li>').join("")+'</ul>'+(rooms.length>shown.length?'<span class="form-hint">And '+(rooms.length-shown.length)+' more.</span>':"");$("#bulk-room-submit").disabled=!!warning}catch(error){preview.innerHTML='<span class="bulk-preview-error">'+esc(error.message)+'</span>';$("#bulk-room-submit").disabled=true}}function updateRangeLabels(){let rows=[...rangeList.querySelectorAll(".bulk-range-row")];rows.forEach((row,index)=>{row.querySelector("legend").textContent="Range "+(index+1);let remove=row.querySelector("[data-remove-range]");remove.disabled=rows.length<=1;remove.setAttribute("aria-label","Remove range "+(index+1))})}rangeList.addEventListener("click",event=>{let remove=event.target.closest("[data-remove-range]");if(!remove||remove.disabled)return;remove.closest(".bulk-range-row").remove();updateRangeLabels();updatePreview()});form.addEventListener("input",updatePreview);form.addEventListener("change",event=>{if(event.target.name==="buildingId"){let building=buildings.find(b=>b.id===event.target.value),max=Math.max(1,Number(building?.floors)||1);rangeList.querySelectorAll('[name="floor"]').forEach(input=>{input.max=String(max);if(Number(input.value)>max)input.value=String(max)})}updatePreview()});$("#bulk-add-range").onclick=()=>{let count=rangeList.querySelectorAll(".bulk-range-row").length,next=count+2,max=Math.max(1,Number(buildings.find(b=>b.id===form.querySelector('[name="buildingId"]').value)?.floors)||1),floor=Math.min(next,max),start=String(next*100+1);rangeList.insertAdjacentHTML("beforeend",roomRangeRow(count+1,start,String(Number(start)+3),floor,max));updateRangeLabels();updatePreview()};let single=$("#single-room-open");single.onclick=()=>{let id=form.querySelector('[name="buildingId"]').value,node=$("#dialog");node.addEventListener("close",()=>roomForm(id),{once:true});node.close()};updateRangeLabels();updatePreview();form.onsubmit=async event=>{event.preventDefault();let current=event.currentTarget;try{let buildingId=current.querySelector('[name="buildingId"]').value,building=buildings.find(item=>item.id===buildingId),rooms=expandRoomRanges(readRanges()),maxFloors=Number(building?.floors)||0;if(maxFloors&&rooms.some(room=>Number(room.floor)>maxFloors))throw Error("A room floor cannot be higher than "+building.floors+" floors in "+building.name+".");let existing=new Set(s.data.rooms.filter(room=>room.buildingId===buildingId).map(room=>String(room.roomNumber).trim().toLocaleLowerCase())),duplicates=rooms.filter(room=>existing.has(room.roomNumber.toLocaleLowerCase())).map(room=>room.roomNumber);if(duplicates.length)throw Error("These room numbers already exist in this building: "+[...new Set(duplicates)].slice(0,8).join(", ")+(duplicates.length>8?" and more.":"."));let equipment=[...new Set(String(new FormData(current).get("equipment")||"").split(",").map(value=>value.trim()).filter(Boolean))];await api("/api/rooms/bulk",{method:"POST",body:JSON.stringify({buildingId,rooms,equipment})});await finishDialogSave(current,"Rooms added",rooms.length+" rooms were added to "+building.name+".")}catch(error){showFormError(current,error.message)}}}function staffForm(id){let item=id?s.data.users.find(x=>x.id===id&&x.role==="staff"):null;if(id&&!item)return toast("Staff account not found","Refresh the workspace and try again.","error");let body=item?'<form id="staff-edit-form" class="form-grid"><label class="form-field"><span class="form-label">Full name</span><input class="text-input" name="name" value="'+esc(item.name)+'" required></label><div class="form-field"><span class="form-label">Work email</span><span class="read-only-value">'+esc(item.email)+'</span><span class="form-hint">Email changes are handled in Supabase Auth.</span></div></form>':'<form id="staff-form" class="form-grid"><label class="form-field"><span class="form-label">Full name</span><input class="text-input" name="name" required></label><label class="form-field"><span class="form-label">Work email</span><input class="text-input" name="email" type="email" required></label><label class="form-field"><span class="form-label">Initial password</span><input class="text-input" name="password" type="password" minlength="8" required><span class="form-hint">At least 8 characters. Share it directly with the staff member. Role: IT Staff.</span></label></form>';let formId=item?"staff-edit-form":"staff-form";dialog(item?"Edit IT Staff account":"Add IT Staff account",item?"Change the name shown in room checks and activity.":"Create a sign-in for someone who performs room rounds.",body,'<button class="button" data-action="close">Cancel</button><button class="button primary" form="'+formId+'">'+(item?"Save changes":"Create account")+'</button>');$("#"+formId).onsubmit=async e=>{e.preventDefault();const form=e.currentTarget;let payload=Object.fromEntries(new FormData(form));try{await api(item?"/api/users/"+encodeURIComponent(item.id):"/api/users",{method:item?"PUT":"POST",body:JSON.stringify(payload)});await finishDialogSave(form,item?"IT Staff account updated":"IT Staff account created",item?"The updated name is visible to the team.":"The staff member can now sign in.")}catch(err){showFormError(form,err.message)}}}
function replacementOptions(){
  const items=s.data.schedules.filter(item=>!isArchivedRecord(item)).flatMap(item=>{
    const room=s.data.rooms.find(entry=>entry.id===item.roomId);
    if(isArchivedLocation(room))return [];
    const building=s.data.buildings.find(entry=>entry.id===room.buildingId);
    const label=[building.name+" / "+room.roomNumber,item.course,item.section,item.instructor,
      item.days.map(day=>DAYS[day]).join(", "),fmtTime(item.startTime)+"–"+fmtTime(item.endTime)].filter(Boolean).join(" · ");
    return [{id:item.id,updatedAt:item.updatedAt,label}];
  });
  return '<fieldset id="replacement-schedules" class="form-field replacement-schedules"><legend>Schedules to replace</legend>'+
    '<label class="form-field"><span class="form-label">Find saved schedules</span><input class="text-input" type="search" id="replacement-search" placeholder="Course, section, or room"></label>'+
    '<div class="replacement-list">'+(items.map(item=>'<label><input type="checkbox" value="'+esc(item.id)+'" data-updated-at="'+esc(item.updatedAt)+'"><span>'+esc(item.label)+'</span></label>').join("")||
    '<p class="form-hint">There are no active schedules to replace.</p>')+'</div><div class="page-actions"><span id="replacement-count" role="status">0 selected</span>'+
    '<button class="button small" type="button" id="replacement-export" disabled>Download selected</button></div></fieldset>';
}
function replacementSelection(){
  const fieldset=$("#replacement-schedules");
  return fieldset?Array.from(fieldset.querySelectorAll("input:checked"),input=>({id:input.value,updated_at:input.dataset.updatedAt})):undefined;
}
function importForm(replace=false){s.importRows=[];let body='<div class="form-field schedule-import">'+(replace?replacementOptions():"")+'<div class="upload-zone">'+ico("upload")+'<strong>Choose an Excel or CSV file</strong><span>Use the template headers. Buildings and rooms must already exist.</span><input id="schedule-file" type="file" accept=".xlsx,.csv" aria-label="Choose Excel or CSV schedule file"></div><div class="fine-print" style="margin-top:8px">Enter up to 500 rows in the Excel template. Section is optional. Use days like Mon, Wed, Fri and times like 08:00.</div><div id="import-feedback"></div><div id="import-preview"></div><button type="button" class="button small" style="margin-top:10px" data-action="template">'+ico("download")+'Download Excel template</button></div>';dialog(replace?"Replace schedules":"Import schedules",replace?"Select the old schedules, then upload their replacements. The selected schedules will be archived when the new ones are saved.":"Preview and validate rows before importing.",body,'<button class="button" data-action="close">Cancel</button><button class="button primary" id="confirm-import" disabled>'+(replace?"Replace schedules":"Import schedules")+'</button>',true);$("#schedule-file").onchange=readImport;$("#confirm-import").onclick=submitImport;$("#dialog [data-action=template]").onclick=makeTemplate;
  if(!replace)return;
  const fieldset=$("#replacement-schedules"),find=$("#replacement-search"),download=$("#replacement-export");
  find.oninput=()=>{const query=find.value.trim().toLowerCase();fieldset.querySelectorAll(".replacement-list label").forEach(label=>{label.hidden=!label.textContent.toLowerCase().includes(query)})};
  fieldset.onchange=e=>{
    if(e.target.type!=="checkbox")return;
    const count=replacementSelection().length;
    $("#replacement-count").textContent=count+" selected";
    download.disabled=count===0;
    readImport({target:$("#schedule-file")});
  };
  download.onclick=()=>downloadScheduleWorkbook(true,replacementSelection().map(item=>item.id));
}
function choice(name,label,val,selected,disabled){return'<span class="choice"><input type="radio" required name="'+name+'" id="'+name+val+'" value="'+val+'" '+(selected===val?"checked":"")+(disabled?" disabled":"")+'><label for="'+name+val+'">'+label+"</label></span>"}
function parseCsv(text){let rows=[],row=[],cell="",quoted=false,source=String(text||"").replace(/^\uFEFF/,"");for(let i=0;i<source.length;i++){let c=source[i];if(quoted){if(c==='"'&&source[i+1]==='"'){cell+='"';i++}else if(c==='"')quoted=false;else cell+=c}else if(c==='"')quoted=true;else if(c===","){row.push(cell);cell=""}else if(c==="\n"){row.push(cell.replace(/\r$/, ""));rows.push(row);row=[];cell=""}else cell+=c}if(cell||row.length){row.push(cell.replace(/\r$/, ""));rows.push(row)}let headers=rows.shift()||[];return rows.map((r,index)=>({...Object.fromEntries(headers.map((h,i)=>[h,r[i]||""])),sourceRow:index+2}))}
function sheetRowsToObjects(rows){if(!Array.isArray(rows)||!rows.length)return[];let headers=rows[0].map(value=>String(value??"").trim());return rows.slice(1).map((row,index)=>({...Object.fromEntries(headers.map((header,column)=>[header,row?.[column]??""])),sourceRow:index+2}))}
let importRead=0;
async function readImport(e){
  const input=e.target, file=input.files?.[0], read=++importRead;
  const current=()=>read===importRead&&input===$("#schedule-file")&&$("#dialog")?.open;
  s.importRows=[];
  $("#confirm-import").disabled=true;
  if($("#replacement-schedules"))$("#confirm-import").textContent="Replace schedules";
  $("#import-feedback").textContent="";
  $("#import-preview").textContent="";
  if(!file)return;
  try{let raw;if(file.name.toLowerCase().endsWith(".csv")){raw=parseCsv(await file.text())}else if(file.name.toLowerCase().endsWith(".xlsx")&&typeof window.readXlsxFile==="function"){let sheets=await window.readXlsxFile(file),rows=Array.isArray(sheets?.[0]?.data)?sheets[0].data:sheets;raw=sheetRowsToObjects(rows)}else throw Error("Choose an .xlsx or .csv file. Save legacy .xls files as .xlsx first.");if(!current())return;
    s.importRows=raw.map(row=>{let o={};Object.entries(row).forEach(([k,v])=>o[String(k).toLowerCase().replace(/[\s_-]+/g,"")]=v);let dayText=String(o.days||o.day||"").trim();let days=dayText?dayText.split(/[;,|]+/).map(x=>{const day=x.trim().toLowerCase();return Object.hasOwn(DAY_MAP,day)?DAY_MAP[day]:-1}):[];let normTime=v=>{if(v instanceof Date&&!Number.isNaN(v.getTime()))return String(v.getUTCHours()).padStart(2,"0")+":"+String(v.getUTCMinutes()).padStart(2,"0");if(typeof v==="number"&&v>=0&&v<1){let n=Math.round(v*1440);return String(Math.floor(n/60)).padStart(2,"0")+":"+String(n%60).padStart(2,"0")}let raw=String(v||"").trim(),match=raw.match(/^(\d{1,2}):(\d{2})(?:\s*(AM|PM))?$/i);if(!match)return raw;let h=Number(match[1]);if(match[3]&&(h<1||h>12))return raw;if(match[3]?.toUpperCase()==="PM"&&h<12)h+=12;if(match[3]?.toUpperCase()==="AM"&&h===12)h=0;return String(h).padStart(2,"0")+":"+match[2]};return{sourceRow:row.sourceRow,building:String(o.building||"").trim(),room:String(o.room||o.roomnumber||"").trim(),instructor:String(o.instructor||"").trim(),course:String(o.course||o.class||"").trim(),section:String(o.section||"").trim(),days,startTime:normTime(o.starttime??o.start),endTime:normTime(o.endtime??o.end)}}).filter(x=>x.building||x.room||x.instructor||x.course||x.section||x.days.length||x.startTime||x.endTime);
    if(!s.importRows.length)throw Error("No schedule rows found.");
    const rows=s.importRows,replaceSelection=replacementSelection();
    if(replaceSelection?.length===0)throw Error("Select the schedules to replace, then review the workbook.");
    $("#import-feedback").textContent="Checking rooms and schedule conflicts...";
    const {errors}=await api("/api/schedules/import",{method:"POST",body:JSON.stringify({rows,preview:true,replaceSelection})});
    if(current())showImportPreview(rows,errors);
  }catch(err){
    if(current())$("#import-feedback").innerHTML='<div class="import-error">'+esc(err.message)+"</div>";
  }
}
function showImportPreview(rows,errors){
  const messages=new Map(errors.map(item=>[item.row,item.error]));
  const rooms=new Map();
  for(const row of rows){
    const building=s.data?.buildings?.find(item=>[item.name,item.code].some(value=>value?.toLowerCase()===row.building.toLowerCase()));
    const label=[building?.name||row.building,row.room].filter(Boolean).join(" / ")||"No room specified";
    const key=label.toLowerCase(), count=rooms.get(key)||{label,total:0};
    count.total++;
    rooms.set(key,count);
  }
  const errorSummary=errors.slice(0,5).map(item=>"<li>Row "+esc(item.row)+": "+esc(item.error)+"</li>").join("");
  $("#import-feedback").innerHTML=errors.length
    ? '<div class="import-error" role="alert">'+errors.length+' of '+rows.length+' rows need changes. Update the file and upload it again.<ul>'+errorSummary+'</ul>'+(errors.length>5?"See the table for every row.":"")+"</div>"
    : '<div class="import-success" role="status">'+rows.length+' rows across '+rooms.size+' '+(rooms.size===1?"room":"rooms")+' are ready to import.</div>';
  const counts=[...rooms.values()].map(room=>esc(room.label)+": "+room.total).join(" &middot; ");
  const entries=rows.map(row=>{
    const error=messages.get(row.sourceRow);
    const cells=[row.sourceRow,row.building,row.room,row.instructor,row.course,row.section,row.days.map(day=>DAYS[day]||"?").join(", "),row.startTime+" - "+row.endTime,error||"Ready"];
    return "<tr>"+cells.map((cell,index)=>"<td"+(error&&index===8?' class="import-row-error"':"")+">"+esc(cell)+"</td>").join("")+"</tr>";
  }).join("");
  $("#import-preview").innerHTML='<p class="fine-print">'+counts+'</p><div class="import-preview" tabindex="0" role="region" aria-label="Schedule import review"><table class="data-table"><thead><tr><th>Row</th><th>Building</th><th>Room</th><th>Instructor</th><th>Course</th><th>Section</th><th>Days</th><th>Time</th><th>Status</th></tr></thead><tbody>'+entries+"</tbody></table></div>";
  const button=$("#confirm-import"), selected=replacementSelection();
  button.disabled=errors.length>0;
  if(selected)button.textContent="Replace "+selected.length+" with "+rows.length;
}
async function submitImport(){
  const button=$("#confirm-import"),input=$("#schedule-file"), selection=$("#replacement-schedules");
  if(button.disabled||!s.importRows.length)return;
  const replaceSelection=replacementSelection(), label=button.textContent;
  input.disabled=button.disabled=true;
  if(selection)selection.disabled=true;
  button.textContent=replaceSelection?"Replacing…":"Importing…";
  try{
    const result=await api("/api/schedules/import",{method:"POST",body:JSON.stringify({rows:s.importRows,replaceSelection})});
    if(button===$("#confirm-import")&&$("#dialog")?.open)$("#dialog").close();
    toast(replaceSelection?"Schedules replaced":"Schedules imported",result.imported+" rows added."+(replaceSelection?" "+result.archived+" old schedules archived.":""));
    await load();
  }catch(err){
    if(button!==$("#confirm-import")||!$("#dialog")?.open)return;
    input.disabled=false;
    if(selection)selection.disabled=false;
    button.textContent=label;
    button.disabled=!!err.errors?.length;
    if(err.errors)showImportPreview(s.importRows,err.errors);
    else $("#import-feedback").innerHTML='<div class="import-error" role="alert">'+esc(err.message)+"</div>";
  }
}
const scheduleColumns=["Building","Room","Instructor","Course","Section","Days","Start time","End time"];
const scheduleEntryRows=500;
function scheduleWorkbookProtection(dataRows){
  // Keep style zero locked and insert the editable text style ahead of named styles.
  const unlockedStyle=1, columns="ABCDEFGH";
  const blank=(col,row)=>'<c r="'+col+row+'" s="'+unlockedStyle+'"/>';
  return {files:{transform:{
    "xl/styles.xml":{transform:xml=>{
      const pattern=/<cellXfs count="(\d+)">(<xf\b[^>]*(?:\/>|>[\s\S]*?<\/xf>))/;
      if(!pattern.test(xml))throw Error("Unexpected Excel styles.");
      return xml.replace(pattern,(_,count,defaultStyle)=>'<cellXfs count="'+(Number(count)+1)+'">'+defaultStyle+
        '<xf numFmtId="49" fontId="0" fillId="0" borderId="0" applyNumberFormat="1" applyProtection="1"><protection locked="0"/></xf>');
    }},
    "xl/worksheets/sheet{id}.xml":{transform:xml=>{
      if(!xml.includes("</sheetData>"))throw Error("Could not protect the Excel sheet.");
      const entries=xml.replace(/<row r="(\d+)"[^>]*>([\s\S]*?)<\/row>/g,(tag,row,cells)=>{
        if(Number(row)===1)return tag.replace(/ s="([1-9]\d*)"/g,(_,style)=>' s="'+(Number(style)+1)+'"');
        const byColumn=new Map([...cells.matchAll(/<c\b[^>]*\br="([A-H])\d+"[^>]*>[\s\S]*?<\/c>/g)].map(([cell,col])=>[col,cell]));
        return '<row r="'+row+'">'+[...columns].map(col=>{
          const cell=byColumn.get(col);
          return cell?cell.replace(/^<c\b([^>]*)>/,(_,attrs)=>"<c"+attrs.replace(/ s="\d+"/,"")+' s="'+unlockedStyle+'">'):blank(col,row);
        }).join("")+"</row>";
      });
      let blanks="";
      for(let row=dataRows+2;row<=Math.max(scheduleEntryRows,dataRows)+1;row++){
        blanks+='<row r="'+row+'">'+[...columns].map(col=>blank(col,row)).join("")+"</row>";
      }
      return entries.replace("</sheetData>",blanks+'</sheetData><sheetProtection sheet="1" objects="1" scenarios="1"/>');
    }}
  }}};
}
async function downloadScheduleWorkbook(exportSchedules=false,selectedIds){
  try{
    if(typeof window.writeXlsxFile!=="function")throw Error("The Excel writer did not load. Refresh and try again.");
    const selection=selectedIds&&new Set(selectedIds);
    const values=exportSchedules?s.data.schedules.filter(item=>!isArchivedRecord(item)&&(!selection||selection.has(item.id))).flatMap(item=>{
      const room=s.data.rooms.find(entry=>entry.id===item.roomId);
      if(isArchivedLocation(room))return [];
      const building=s.data.buildings.find(entry=>entry.id===room.buildingId);
      return [[building.name,room.roomNumber,item.instructor,item.course,item.section,item.days.map(day=>DAYS[day]).join(", "),item.startTime,item.endTime]];
    }):[];
    if(exportSchedules&&!values.length)return toast("No active schedules","Add a schedule before exporting.");
    const header=scheduleColumns.map(value=>({value,fontWeight:"bold",backgroundColor:"#27272a",textColor:"#ffffff"}));
    const data=[header,...values.map(row=>row.map(value=>({value:String(value??""),type:String})))];
    const minimumWidths=[16,10,22,25,14,19,14,14];
    const columns=scheduleColumns.map((label,index)=>({width:values.reduce((width,row)=>Math.max(width,Math.min(48,String(row[index]??"").length+3)),Math.max(minimumWidths[index],label.length+3))}));
    await window.writeXlsxFile(data,{sheet:"Schedules",columns,stickyRowsCount:1},{features:[scheduleWorkbookProtection(values.length)]})
      .toFile(exportSchedules?"rounds-schedules.xlsx":"rounds-schedule-template.xlsx");
  }catch(error){toast("Could not download workbook",error.message,"error")}
}
function makeTemplate(){return downloadScheduleWorkbook()}
function checkForm(t,readonly){let old=t.check||{},photo=old.photo||"",body='<form id="check-form"><div class="demo-banner check-summary"><div class="check-handoff"><strong>'+esc(t.room.name)+' · '+esc(fmtTime(t.schedule.startTime))+' handoff</strong>'+badge(t)+'</div><span>'+esc(t.building.name)+' · Room '+esc(t.room.roomNumber)+'<br>'+esc(t.schedule.course)+' · '+esc(t.schedule.instructor)+'</span></div><fieldset class="check-section"><legend class="check-section-title">Is the room PC being used?</legend><div class="choice-row">'+choice("pcInUse","Yes","yes",old.pcInUse||(readonly?"unknown":""),readonly)+choice("pcInUse","No","no",old.pcInUse||(readonly?"unknown":""),readonly)+choice("pcInUse","Not checked","unknown",old.pcInUse||(readonly?"unknown":""),readonly)+'</div></fieldset><fieldset class="check-section"><legend class="check-section-title">Is a personal laptop connected by HDMI?</legend><div class="choice-row">'+choice("laptopHdmi","No","no",old.laptopHdmi||(readonly?"unknown":""),readonly)+choice("laptopHdmi","Yes","yes",old.laptopHdmi||(readonly?"unknown":""),readonly)+choice("laptopHdmi","Not checked","unknown",old.laptopHdmi||(readonly?"unknown":""),readonly)+'</div></fieldset><fieldset class="check-section"><legend class="check-section-title">TV or display condition</legend><div class="choice-row">'+choice("display","Looks normal","normal",old.display||(readonly?"unknown":""),readonly)+choice("display","Needs attention","attention",old.display||(readonly?"unknown":""),readonly)+choice("display","Damaged","damaged",old.display||(readonly?"unknown":""),readonly)+choice("display","Not checked","unknown",old.display||(readonly?"unknown":""),readonly)+'</div></fieldset><label class="form-field"><span class="form-label">Notes</span><textarea class="textarea" name="notes" placeholder="Add details for follow-up…">'+esc(old.notes||"")+"</textarea></label>"+(readonly?(photo?'<img class="photo-preview" src="'+esc(photo)+'" alt="Room check photo">':""):'<img id="check-photo-preview" class="photo-preview" alt="Room check photo" hidden>')+(readonly?"":'<label class="form-field" style="margin-top:12px"><span class="form-label">Add a photo (optional)</span><input id="check-photo" class="text-input" type="file" accept="image/*" capture="environment"></label>')+"</form>";let foot=readonly?'<button class="button" data-action="close">Close</button>':'<button class="button" data-action="close">Cancel</button><button class="button primary" form="check-form">Save room check</button>';dialog(readonly?"Room check":"Check room",readonly?"Saved observations and issue history.":"Record what is present. Issues remain open until an Admin resolves them.",body,foot);if(readonly){$("#check-form textarea").readOnly=true;return}let photoRead=0;
  $("#check-photo").onchange=async e=>{
    const input=e.target, file=input.files?.[0], read=++photoRead;
    const preview=$("#check-photo-preview"), submit=$('[form="check-form"]');
    const current=()=>read===photoRead&&input===$("#check-photo")&&$("#dialog")?.open;
    photo="";
    preview.hidden=true;
    preview.removeAttribute("src");
    submit.disabled=false;
    if(!file)return;
    if(file.size>1800000){toast("Photo too large","Choose an image under 1.8 MB.");return}
    submit.disabled=true;
    try{
      const data=await new Promise((resolve,reject)=>{
        const reader=new FileReader();
        reader.onload=()=>resolve(reader.result);
        reader.onerror=()=>reject(reader.error);
        reader.readAsDataURL(file);
      });
      if(!current())return;
      photo=data;
      preview.src=photo;
      preview.hidden=false;
    }catch(error){
      if(current())toast("Could not load photo",error?.message,"error");
    }finally{
      if(current())submit.disabled=false;
    }
  };
  $("#check-form").onsubmit=async e=>{e.preventDefault();const form=e.currentTarget;let f=new FormData(form);try{let saved=await api("/api/rounds/"+t.id+"/complete",{method:"POST",body:JSON.stringify({pcInUse:f.get("pcInUse"),laptopHdmi:f.get("laptopHdmi"),display:f.get("display"),notes:f.get("notes"),photo})});await finishDialogSave(form,"Room check saved",saved.photoWarning||"The team can see this update now.")}catch(err){showFormError(form,err.message)}}}
function updatePlannerDraft(e){
  const input=e.target, field=input.dataset.plannerField, draft=s.schedulePlanner.drafts[Number(input.dataset.plannerIndex)];
  const target=input.dataset.plannerSection===undefined?draft:draft?.sections[Number(input.dataset.plannerSection)];
  if(!target||!field)return;
  if(field==="days"){
    const day=Number(input.value);
    target.days=input.checked?[...new Set([...target.days,day])]:target.days.filter(value=>value!==day);
  }else target[field]=input.value;
}
function plannerSchedules(drafts){
  return drafts.flatMap(({sections,...shared},index)=>{
    const used=new Set();
    return sections.map((item,sectionIndex)=>{
      const section=item.section.trim(), days=[...new Set(item.days)].sort((a,b)=>a-b);
      const label="Time slot "+(index+1)+", section "+(sectionIndex+1);
      if(sections.length>1&&!section)throw Error(label+": enter a section name.");
      if(!days.length)throw Error(label+": select at least one day.");
      for(const day of days){
        if(used.has(day))throw Error("Time slot "+(index+1)+": "+DAYS[day]+" is selected for more than one section.");
        used.add(day);
      }
      return {...shared,section,days};
    });
  });
}
async function submitPlanner(e){
  e.preventDefault();
  const form=e.currentTarget, planner=s.schedulePlanner;
  if(!planner.roomId)return showFormError(form,"Choose a room before adding schedules.");
  if(!planner.drafts.length)return showFormError(form,"Add at least one time slot.");
  let schedules;
  try{schedules=plannerSchedules(planner.drafts)}catch(error){return showFormError(form,error.message)}
  if(planner.saving)return;
  planner.saving=true;
  form.inert=true;
  let result;
  try{
    result=await api("/api/schedules/bulk",{method:"POST",body:JSON.stringify({roomId:planner.roomId,schedules})});
  }catch(error){
    return showFormError(form,error.message);
  }finally{
    planner.saving=false;
    form.inert=false;
  }
  planner.drafts=[];
  render();
  const count=result.created||schedules.length;
  toast("Schedules added",count+(count===1?" schedule saved":" schedules saved")+" for this room.");
  try{await load()}catch(error){toast("Saved, but refresh failed",error.message,"error")}
}
function handleAndroidBack(event){
  const picker=$('[data-room-picker-input][aria-expanded="true"]');
  const modal=$("#dialog");
  const menuOpen=s.more||s.menu||s.notice;
  if(!picker&&!modal?.open&&!menuOpen&&(!s.user||!s.data||s.page==="overview"))return;
  event.preventDefault();
  if(picker)return closeRoomOptions(picker);
  if(modal?.open){
    if(!modal.querySelector('[data-pending="true"],[aria-busy="true"]'))modal.close();
    return;
  }
  if(gridSaving||s.schedulePlanner.saving)return;
  if(menuOpen)s.more=s.menu=s.notice=false;
  else if(s.page==="rounds"&&s.issuePage!==null)s.issuePage=null;
  else if(s.page==="timetable"&&gridPlan&&(gridBrush||gridClip||gridSelection))return gridCommand("clear");
  else s.page="overview";
  render();
}
window.addEventListener("rounds-back",handleAndroidBack);
function bind(){
  app.onclick=async e=>{
    if(!e.target.closest('.room-combobox'))app.querySelectorAll('[data-room-picker-input]').forEach(closeRoomOptions);
    let option=e.target.closest('[data-room-option]');if(option){chooseRoomOption(option);return}
    let page=e.target.closest('[data-page]'),b=e.target.closest('[data-action]');
    if(page){if(page.dataset.page==='more'){s.more=!s.more;s.menu=false;return render()}if(!nav().some(x=>x[0]===page.dataset.page))return;s.more=false;if(page.dataset.activityView)s.activityView=page.dataset.activityView;s.page=page.dataset.page;if(s.page==='rounds'){
      s.issuePage=null;
      if(page.hasAttribute("data-overdue"))Object.assign(s.lists.rounds,{status:"overdue",building:"all",search:""});
    }return render()}
    if(!b)return;let a=b.dataset.action,id=b.dataset.id,t=tasks().find(x=>x.id===id);
    try{
      if(a==='open-issues'){
        const previous=s.issuePage;
        s.issuePage=b.dataset.issuePage===undefined?null:Number(b.dataset.issuePage);
        if(s.issuePage===null)return render();
        try{await load()}catch(error){if(s.issuePage===Number(b.dataset.issuePage))s.issuePage=previous;render();throw error}
        return;
      }
      if(a==='building-collapse'){let buildingId=String(id);if(s.collapsedBuildings.has(buildingId))s.collapsedBuildings.delete(buildingId);else s.collapsedBuildings.add(buildingId);return render()}
      if(a==='activity-view'){s.activityView=b.dataset.view==='checks'?'checks':'team';return render()}
      if(a==='archive-view'){let kind=b.dataset.kind;if(s.archiveView[kind]){s.archiveView[kind]=b.dataset.view;if(kind==='schedules')s.lists.schedules.state='all';return render()}}
      if(a==='record-edit'){if(b.dataset.entity==='buildings')return buildingForm(id);if(b.dataset.entity==='rooms')return roomForm(null,id);if(b.dataset.entity==='users')return staffForm(id)}
      if(a==='record-archive'||a==='record-restore')return archiveRecord(b.dataset.entity,id,a==='record-archive',archiveEntityName(b.dataset.entity),b)
      if(a==='record-delete')return deleteEntity(b.dataset.entity,id,archiveEntityName(b.dataset.entity),b)
      if(a==='list-reset'&&listDefaults[b.dataset.list]){s.lists[b.dataset.list]={...listDefaults[b.dataset.list]};return render()}
      if(a==='close-more'){s.more=false;return render()}
      if(a==='schedule')return scheduleForm(s.page==="timetable"?s.timetable.roomId:null)
      if(a==='schedule-planner')return openSchedulePlanner()
      if(a==='schedule-list'){s.page='schedule';return render()}
      if(a==='add-planner-slot'){if(s.schedulePlanner.saving)return;if(app.querySelector('[data-room-picker-value="planner-room"]')?.value!==s.schedulePlanner.roomId)return toast('Choose a room first','Select a room from the suggestions before adding a time slot.','error');if(plannerScheduleCount()>=100)return toast('Slot limit reached','Save up to 100 schedules in one batch.','error');s.schedulePlanner.drafts.push(plannerDraft());return render()}
      if(a==='schedule-days'){
        const days=b.dataset.days.split(',');
        b.closest('.day-picker').querySelectorAll('input').forEach(input=>{input.checked=days.includes(input.value)});
        return;
      }
      if(a==='add-planner-section'||a==='remove-planner-section'){
        if(b.form?.dataset.pending==='true')return;
        const index=Number(b.dataset.index), draft=s.schedulePlanner.drafts[index];
        if(!draft)return;
        if(a==='add-planner-section'){
          if(plannerScheduleCount()>=100)return toast('Slot limit reached','Save up to 100 schedules in one batch.','error');
          draft.sections.push({section:'',days:[]});
          render();
          $('[data-planner-index="'+index+'"][data-planner-section="'+(draft.sections.length-1)+'"][data-planner-field="section"]')?.focus();
        }else if(draft.sections.length>1){
          draft.sections.splice(Number(b.dataset.sectionIndex),1);
          render();
          $('[data-action="add-planner-section"][data-index="'+index+'"]')?.focus();
        }
        return;
      }
      if(a==='planner-days'||a==='clear-planner-days'){
        if(b.form?.dataset.pending==='true')return;
        const item=s.schedulePlanner.drafts[Number(b.dataset.index)]?.sections[Number(b.dataset.sectionIndex)];
        if(item){
          item.days=b.dataset.days?b.dataset.days.split(',').map(Number):[];
          b.closest('.planner-section-row').querySelectorAll('[data-planner-field="days"]').forEach(input=>{input.checked=item.days.includes(Number(input.value))});
        }
        return;
      }
      if(a==='cancel-planner-draft'){
        if(b.form?.dataset.pending==='true')return;
        s.schedulePlanner.drafts=[];
        render();
        $('[data-planner-building]')?.focus();
        return;
      }
      if(a==='remove-planner-slot'){s.schedulePlanner.drafts.splice(Number(b.dataset.index),1);return render()}
      if(a==='planner-day'){s.schedulePlanner.activeDay=Number(b.dataset.day);return render()}
      if(a==='edit-schedule')return editScheduleForm(id)
      if(a==='toggle-schedule'){let item=s.data.schedules.find(x=>x.id===id);if(!item)return;await api('/api/schedules/'+encodeURIComponent(id),{method:'PUT',body:JSON.stringify({...item,active:!item.active})});await load();return toast(item.active?'Schedule paused':'Schedule resumed',item.active?'No new handoff checks will be created.':'Handoff checks will use this schedule.')}
      if(a==='building')return buildingForm()
      if(a==='room')return roomForm(b.dataset.building)
      if(a==='bulk-room')return bulkRoomForm(b.dataset.building)
      if(a==='staff')return staffForm()
      if(a==='import')return importForm()
      if(a==='replace-schedules')return importForm(true)
      if(a==='template')return makeTemplate()
      if(a==='export-schedules')return downloadScheduleWorkbook(true)
      if(a==='dismiss'){localStorage.setItem('rounds-hide-demo','1');return render()}
      if(a==='notice'){s.notice=!s.notice;s.menu=false;return render()}
      if(a==='menu'){s.menu=!s.menu;s.notice=false;return render()}
      if(a==='close')return $('#dialog').close()
      if(a==='logout'){if(gridSaving||s.schedulePlanner.saving||(roomDrafts.size||s.schedulePlanner.drafts.length)&&!confirm('Discard unsaved room plans and sign out?'))return;await api('/api/logout',{method:'POST',body:'{}'});events?.close();window.roundsSupabase?.unsubscribe();s.live=false;s.menu=false;s.more=false;s.alertStatusSignature=null;s.issuePage=null;s.loadedDate=null;s.refreshPending=false;refreshSession++;clearTimeout(refreshTimer);refreshTimer=null;s.user=null;s.data=null;return login('')}
      if(a==='check'&&t){if(!t.claimedBy){await api('/api/rounds/'+id+'/claim',{method:'POST',body:'{}'});await load();t=tasks().find(x=>x.id===id);toast('Room check claimed','This room is marked in progress for you.')}if(t)return checkForm(t,false);return toast('Check unavailable','The schedule changed. Choose a current round.','error')}
      if(a==='view'||a==='history-view'){const session=refreshSession,page=s.page;let record=await api('/api/rounds/'+encodeURIComponent(id));if(session!==refreshSession||s.page!==page||$("#dialog")?.open)return;checkForm(record.round,true);if(record.photoWarning)toast('Photo unavailable',record.photoWarning,'error');return}
      if(a==='resolve'&&(t||s.data.openIssues?.rounds.some(round=>round.id===id))){try{await api('/api/rounds/'+encodeURIComponent(id)+'/resolve',{method:'POST',body:'{}'})}finally{await load()}return toast('Issue resolved','The round history remains available.')}
    }catch(err){toast('Could not complete action',err.message)}
  };
  app.oninput=e=>{let input=e.target;if(input.matches('[data-room-picker-input]')){let hidden=app.querySelector('[data-room-picker-value="'+input.dataset.pickerId+'"]');if(hidden)hidden.value='';if(input.dataset.plannerRoom==='true'){let button=app.querySelector('[data-action="add-planner-slot"]');if(button)button.disabled=true}renderRoomOptions(input)}if(input.matches('[data-planner-index][data-planner-field]'))updatePlannerDraft(e);updateListControl(e)};
  app.onchange=e=>{let target=e.target;if(target.matches('[data-room-building]'))clearRoomPicker(target);if(target.dataset.timetable){if(gridSaving){target.value=s.timetable[target.dataset.timetable];return}gridSelection=null;const field=target.dataset.timetable;s.timetable[field]=target.value;render();$('[data-timetable="'+field+'"]')?.focus();return}if(target.matches('[data-planner-building]')){s.schedulePlanner.buildingId=target.value;s.schedulePlanner.roomId='';s.schedulePlanner.roomQuery='';render()}if(target.matches('[data-planner-index][data-planner-field]'))updatePlannerDraft(e);updateListControl(e)};
  app.onfocusin=e=>{if(e.target.matches('[data-room-picker-input]'))renderRoomOptions(e.target)};
  app.onfocusout=e=>{let input=e.target;if(input.matches('[data-room-picker-input]'))setTimeout(()=>{if(!input.closest('.room-combobox')?.contains(document.activeElement))closeRoomOptions(input)},100)};
  app.onkeydown=e=>{let input=e.target;if(!input.matches('[data-room-picker-input]'))return;let list=input.closest('.room-combobox')?.querySelector('[role="listbox"]'),options=[...(list?.querySelectorAll('[data-room-option]')||[])],active=Number(input.dataset.activeOption||'-1');if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();renderRoomOptions(input);options=[...(list?.querySelectorAll('[data-room-option]')||[])];if(!options.length)return;active=e.key==='ArrowDown'?(active+1)%options.length:(active<=0?options.length-1:active-1);input.dataset.activeOption=String(active);input.setAttribute('aria-activedescendant',options[active].id);options.forEach((option,index)=>option.setAttribute('aria-selected',String(index===active)));return}if(e.key==='Enter'&&input.getAttribute('aria-expanded')==='true'){e.preventDefault();if(options[active])chooseRoomOption(options[active]);else if(options.length)chooseRoomOption(options[0]);return}if(e.key==='Escape')closeRoomOptions(input)};
  const editor=$('.week-editor');if(editor)bindWeek(editor);
  let plannerForm=$('#planner-form');if(plannerForm){plannerForm.inert=!!s.schedulePlanner.saving;plannerForm.onsubmit=submitPlanner}
}
let refreshWork, refreshTimer, refreshSession=0;
function queueRefresh(){
  if(!s.user)return;
  s.refreshPending=true;
  if($("#dialog")?.open||refreshWork||refreshTimer)return;
  refreshTimer=setTimeout(()=>{
    refreshTimer=null;
    if(s.refreshPending)load().catch(error=>toast("Could not refresh rounds",error.message,"error"));
  },150);
}
function load(){
  if($("#dialog")?.open){s.refreshPending=true;return Promise.resolve()}
  clearTimeout(refreshTimer);
  refreshTimer=null;
  s.refreshPending=true;
  if(!refreshWork){
    const session=refreshSession;
    refreshWork=refreshWorkspace(session).finally(()=>{
      refreshWork=null;
      if(s.refreshPending&&!$("#dialog")?.open)queueRefresh();
    });
  }
  return refreshWork;
}
async function refreshWorkspace(session){
  while(s.refreshPending&&s.user&&session===refreshSession&&!$("#dialog")?.open){
    s.refreshPending=false;
    const date=today(), page=s.page==="rounds"?s.issuePage:null;
    const previous=s.data?.audit?new Set(s.data.audit.map(x=>String(x.id))):null;
    const data=await api("/api/state?date="+date+(page===null?"":"&issuePage="+page));
    if(session!==refreshSession)return;
    if($("#dialog")?.open){s.refreshPending=true;return}
    s.data=data;
    s.user=data.user;
    if(s.loadedDate!==date||s.alertStatusSignature===null)s.alertStatusSignature=statusSignature();
    s.loadedDate=date;
    if(s.page==="rounds"&&page!==null&&s.issuePage===page&&data.openIssues)s.issuePage=data.openIssues.page;
    const incoming=previous?data.audit.filter(x=>!previous.has(String(x.id))&&x.actorId!==s.user.id):[];
    if(s.page==="timetable"&&s.user.role==="admin")redrawGrid();else render();
    if(incoming.length){
      const latest=incoming[0];
      if(incoming.length>1)toast("New workspace activity",incoming.length+" changes. Latest: "+latest.action+" - "+latest.detail);
      else toast(latest.action,latest.detail+" - "+latest.actor);
    }
  }
}
function updateTimeSensitiveStatuses(){if(!s.user||!s.data)return;if(s.loadedDate!==today()){queueRefresh();return}if($("#dialog")?.open)return;let current=statusSignature(),previous=s.alertStatusSignature;if(previous===null){s.alertStatusSignature=current;return}if(current===previous)return;let old=new Map(previous.split("|").filter(Boolean).map(part=>{let i=part.lastIndexOf(":");return[part.slice(0,i),part.slice(i+1)]})),newHandoffs=tasks().filter(t=>["upcoming",undefined].includes(old.get(t.id))&&statusOf(t)==="due"),newOverdue=tasks().filter(t=>["upcoming","due","progress",undefined].includes(old.get(t.id))&&statusOf(t)==="overdue");if(newHandoffs.length===1){let t=newHandoffs[0];toast("Room round due",t.room.name+" · "+t.schedule.instructor)}else if(newHandoffs.length>1)toast("Room rounds due",newHandoffs.length+" instructor handoffs need a check.");if(newOverdue.length===1){let t=newOverdue[0];toast("Room check overdue",t.room.name+" · "+t.schedule.instructor)}else if(newOverdue.length>1)toast("Room checks overdue",newOverdue.length+" handoffs still need a check.");s.alertStatusSignature=current;let focus=document.activeElement,focusId=focus?.id,page=focus?.dataset?.page,action=focus?.dataset?.action,actionId=focus?.dataset?.id,selection=focus&&"selectionStart" in focus?focus.selectionStart:null,scroll=window.scrollY;render();window.scrollTo(0,scroll);let target=focusId?document.getElementById(focusId):page?document.querySelector('[data-page="'+page+'"]'):action?document.querySelector('[data-action="'+action+'"]'+(actionId?'[data-id="'+actionId+'"]':'')):null;if(target){target.focus();if(selection!==null&&target.setSelectionRange)target.setSelectionRange(selection,selection)}}
let events;
function connect(){
  events?.close();
  const status=online=>{
    if(!s.user||s.live===online)return;
    s.live=online;
    if(online)queueRefresh();
    else render();
  };
  if(window.roundsSupabase){window.roundsSupabase.subscribe(queueRefresh,status);return}
  events=new EventSource("/api/events");
  events.onopen=()=>status(true);
  events.onerror=()=>status(false);
  events.addEventListener("update",queueRefresh);
}
document.addEventListener("visibilitychange",()=>{
  if(document.visibilityState==="visible"&&s.user)queueRefresh();
});
async function boot(){try{let r=await api("/api/session");if(r.user){s.user=r.user;await load();connect()}else login("")}catch(e){app.innerHTML='<main class="login-shell"><section class="login-story"><div class="login-story-content"><h1 class="login-heading">Rounds is offline.</h1><p class="login-story-copy">'+esc(e.message)+' Check the Supabase configuration and internet connection, then refresh.</p></div></section></main>'}}
document.addEventListener("click",e=>{if(e.target.closest("[data-action=theme]")){toggleTheme();return}if(!e.target.closest(".relative")&&(s.menu||s.notice)){s.menu=false;s.notice=false;render()}});

boot();setInterval(updateTimeSensitiveStatuses,15000);
