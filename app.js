(() => {
"use strict";
const CFG = window.APP_CONFIG || {};
const DB = (CFG.databaseURL || "").replace(/\/$/,"");
const ROOT = (CFG.rootPath || "data").replace(/^\/|\/$/g,"");
const $ = id => document.getElementById(id);
const state = {devices:{},inventory:{},parts:{},management:{transactions:{},projects:{}}};
const money = n => `${(Number(n)||0).toLocaleString("ar-EG")} ج.م`;
const today = () => new Date().toISOString().slice(0,10);
const esc = s => String(s ?? "").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const key = prefix => `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2,7)}`;
const dbPath = path => `${DB}/${ROOT}/${path}.json`;
async function api(path, method="GET", body=null) {
  if(!DB) throw new Error("رابط قاعدة البيانات غير مضبوط");
  const res = await fetch(dbPath(path),{method,headers:{"Content-Type":"application/json"},body:body===null?undefined:JSON.stringify(body)});
  if(!res.ok) throw new Error(`فشل الاتصال بقاعدة البيانات (${res.status})`);
  return res.status===204?null:res.json();
}
function toast(msg,error=false){const el=$("toast");el.textContent=msg;el.className=`toast show${error?" error":""}`;setTimeout(()=>el.className="toast",2800)}
function setConnection(ok,msg){$("connectionDot").parentElement.className=`connection ${ok?"ok":"bad"}`;$("connectionText").textContent=msg}
function list(obj){return Object.entries(obj||{}).map(([id,v])=>({...v,_id:id})).sort((a,b)=>String(b.receiveDate||b.date||b.id||"").localeCompare(String(a.receiveDate||a.date||a.id||"")))}
async function loadAll(){
  try{
    setConnection(false,"جاري تحميل البيانات...");
    const [devices,inventory,parts,management]=await Promise.all([
      api("devices"),api("inventory"),api("parts"),api("management")
    ]);
    state.devices=devices||{};state.inventory=inventory||{};state.parts=parts||{};state.management=management||{transactions:{},projects:{}};
    state.management.transactions ||= {};state.management.projects ||= {};
    setConnection(true,"متصل بقاعدة البيانات");
    renderAll();
  }catch(e){setConnection(false,"تعذر الاتصال");toast(e.message,true);renderAll()}
}
function renderAll(){renderDashboard();renderRepairs();renderInventory();renderCash();renderProjects();renderClients();renderReports()}
function nav(page){
  document.querySelectorAll(".page").forEach(p=>p.classList.toggle("active",p.id===`page-${page}`));
  document.querySelectorAll(".nav-link").forEach(b=>b.classList.toggle("active",b.dataset.page===page));
  const titles={dashboard:"لوحة التحكم",repairs:"الصيانة والاستلام",inventory:"المخزون والمبيعات",cash:"الخزنة والحسابات",projects:"الكاميرات والمشروعات",clients:"العملاء والمديونيات",reports:"التقارير"};
  $("pageTitle").textContent=titles[page]||"إدارة المحل";$("sidebar").classList.remove("open");
}
function table(headers,rows,empty="لا توجد بيانات مسجلة"){return `<table><thead><tr>${headers.map(h=>`<th>${h}</th>`).join("")}</tr></thead><tbody>${rows.length?rows.join(""):`<tr><td class="empty" colspan="${headers.length}">${empty}</td></tr>`}</tbody></table>`}
function renderDashboard(){
 const dev=list(state.devices),stock=list(state.inventory),tx=list(state.management.transactions);
 const active=dev.filter(d=>d.status!=="تم التسليم").length;
 const inc=tx.filter(t=>t.type==="income"&&t.date===today()).reduce((s,t)=>s+Number(t.amount||0),0);
 const exp=tx.filter(t=>t.type==="expense"&&t.date===today()).reduce((s,t)=>s+Number(t.amount||0),0);
 $("statRepairs").textContent=active.toLocaleString("ar-EG");$("statIncome").textContent=money(inc);$("statExpense").textContent=money(exp);$("statStock").textContent=stock.length.toLocaleString("ar-EG");
 const rows=dev.slice(0,6).map(d=>`<tr><td>${esc(d.name)}</td><td>${esc(d.type)}</td><td><span class="status ${d.status==="تم التسليم"?"done":d.status==="قطع غير متوفرة"?"warn":""}">${esc(d.status||"غير محدد")}</span></td><td>${money(d.cost)}</td></tr>`);
 $("recentRepairs").innerHTML=table(["العميل","الجهاز","الحالة","التكلفة"],rows,"لا توجد أجهزة مسجلة");
}
function renderRepairs(){
 const q=($("repairSearch")?.value||"").trim().toLowerCase(),st=$("repairStatus")?.value||"";
 const rows=list(state.devices).filter(d=>(!st||d.status===st)&&`${d.name} ${d.phone} ${d.type} ${d.imei}`.toLowerCase().includes(q)).map(d=>`<tr><td>${esc(d.name)}</td><td>${esc(d.phone||"-")}</td><td>${esc(d.type)}</td><td>${esc(d.fault||"-")}</td><td><span class="status ${d.status==="تم التسليم"?"done":d.status==="قطع غير متوفرة"?"warn":""}">${esc(d.status||"-")}</span></td><td>${money(d.cost)}</td><td>${money(d.paid)}</td><td><button class="table-action" data-status="${esc(d._id)}">تغيير الحالة</button></td></tr>`);
 $("repairsTable").innerHTML=table(["العميل","الهاتف","الجهاز","العطل","الحالة","التكلفة","المدفوع","إجراء"],rows);
}
function renderInventory(){
 const q=($("stockSearch")?.value||"").toLowerCase(),low=$("stockFilter")?.value==="low";
 const rows=list(state.inventory).filter(x=>(!low||Number(x.qty)<=2)&&`${x.name} ${x.category} ${x.notes}`.toLowerCase().includes(q)).map(x=>`<tr><td>${esc(x.name)}</td><td>${esc(x.category||"عام")}</td><td>${Number(x.qty)||0}</td><td>${money(x.costPrice)}</td><td>${money(x.sellingPrice)}</td><td>${esc(x.notes||"-")}</td><td><button class="table-action" data-qty="${esc(x._id)}" data-delta="1">＋</button><button class="table-action" data-qty="${esc(x._id)}" data-delta="-1">−</button></td></tr>`);
 $("stockTable").innerHTML=table(["الصنف","التصنيف","الكمية","التكلفة","سعر البيع","مكان التخزين","تعديل"],rows);
}
function renderCash(){
 const tx=list(state.management.transactions),q=($("cashSearch")?.value||"").toLowerCase(),type=$("cashType")?.value||"";
 const filtered=tx.filter(t=>(!type||t.type===type)&&`${t.description} ${t.category}`.toLowerCase().includes(q));
 const inc=tx.filter(t=>t.type==="income").reduce((s,t)=>s+Number(t.amount||0),0),exp=tx.filter(t=>t.type==="expense").reduce((s,t)=>s+Number(t.amount||0),0);
 $("cashIncome").textContent=money(inc);$("cashExpense").textContent=money(exp);$("cashNet").textContent=money(inc-exp);
 $("cashTable").innerHTML=table(["التاريخ","النوع","البيان","التصنيف","المبلغ"],filtered.map(t=>`<tr><td>${esc(t.date)}</td><td><span class="status ${t.type==="income"?"done":"warn"}">${t.type==="income"?"قبض":"مصروف"}</span></td><td>${esc(t.description)}</td><td>${esc(t.category||"-")}</td><td>${money(t.amount)}</td></tr>`));
}
function renderProjects(){
 const rows=list(state.management.projects).map(p=>`<tr><td>${esc(p.name)}</td><td>${esc(p.client||"-")}</td><td>${esc(p.phone||"-")}</td><td>${esc(p.status||"جديد")}</td><td>${money(p.quote)}</td><td>${money(p.deposit)}</td><td>${money(p.expenses)}</td><td>${money(Number(p.quote||0)-Number(p.expenses||0))}</td></tr>`);
 $("projectsTable").innerHTML=table(["المشروع","العميل","الهاتف","الحالة","المقايسة","المقدم","المصروفات","فرق مبدئي"],rows);
}
function renderClients(){
 const map={};list(state.devices).forEach(d=>{const k=(d.phone||d.name||"غير معروف").trim();if(!map[k])map[k]={name:d.name||"عميل",phone:d.phone||"",count:0,debt:0};map[k].count++;if(d.status==="تم التسليم")map[k].debt+=Math.max(0,Number(d.cost||0)-Number(d.paid||0))});
 const clients=Object.values(map),q=($("clientSearch")?.value||"").toLowerCase();
 $("clientCount").textContent=clients.length.toLocaleString("ar-EG");$("clientDebt").textContent=money(clients.reduce((s,c)=>s+c.debt,0));
 $("clientsTable").innerHTML=table(["العميل","الهاتف","عدد الأجهزة","المتبقي على الأجهزة المسلمة"],clients.filter(c=>`${c.name} ${c.phone}`.toLowerCase().includes(q)).map(c=>`<tr><td>${esc(c.name)}</td><td>${esc(c.phone||"-")}</td><td>${c.count}</td><td>${money(c.debt)}</td></tr>`));
}
function renderReports(){
 const dev=list(state.devices),stock=list(state.inventory),projects=list(state.management.projects);
 $("reportDevices").textContent=dev.length;$("reportRepairValue").textContent=money(dev.reduce((s,d)=>s+Number(d.cost||0),0));
 $("reportStockValue").textContent=money(stock.reduce((s,x)=>s+Number(x.qty||0)*Number(x.costPrice||0),0));$("reportProjects").textContent=projects.length;
}
function field(name,label,type="text",opts={}){const id=opts.id||name;let input="";if(type==="select")input=`<select id="${id}" name="${name}" ${opts.required?"required":""}>${(opts.options||[]).map(o=>`<option value="${esc(o.value)}">${esc(o.label)}</option>`).join("")}</select>`;else if(type==="textarea")input=`<textarea id="${id}" name="${name}" placeholder="${esc(opts.placeholder||"")}"></textarea>`;else input=`<input id="${id}" name="${name}" type="${type}" ${opts.required?"required":""} ${opts.value!==undefined?`value="${esc(opts.value)}"`:""} placeholder="${esc(opts.placeholder||"")}">`;return `<div class="field ${opts.full?"full":""}"><label for="${id}">${label}${opts.required?" *":""}</label>${input}</div>`}
function openForm(title,fields,onSave){$("modalTitle").textContent=title;$("modalFields").innerHTML=fields;$("modalBackdrop").classList.add("show");$("modalForm").onsubmit=async e=>{e.preventDefault();const data=Object.fromEntries(new FormData(e.currentTarget).entries());try{await onSave(data);$("modalBackdrop").classList.remove("show");e.currentTarget.reset();toast("تم حفظ البيانات بنجاح");await loadAll()}catch(err){toast(err.message,true)}}}
function closeForm(){$("modalBackdrop").classList.remove("show")}
function addRepair(){
 const status=["جاهز للصيانة","قيد الصيانة","انتهى (جاهز)","قطع غير متوفرة","تم التسليم"];
 openForm("استلام جهاز جديد",
 field("name","اسم العميل","text",{required:true})+field("phone","رقم الهاتف","tel",{required:true})+
 field("type","نوع الجهاز / الموديل","text",{required:true})+field("imei","IMEI أو رقم تسلسلي")+
 field("fault","العطل","text",{required:true,full:true})+field("accessories","الملحقات المستلمة")+
 field("cost","التكلفة المتفق عليها","number",{value:0})+field("paid","المبلغ المدفوع","number",{value:0})+
 field("receiveDate","تاريخ الاستلام","date",{value:today()})+field("deliveryDate","موعد التسليم المتوقع","date")+
 field("status","الحالة","select",{options:status.map(s=>({value:s,label:s}))})+field("notes","ملاحظات","textarea",{full:true}),
 async d=>{const id=key("ID");const cost=Number(d.cost)||0,paid=Number(d.paid)||0;await api(`devices/${id}`,"PUT",{id,...d,cost,paid,remaining:Math.max(0,cost-paid),createdAt:new Date().toISOString()})});
}
function addStock(){
 openForm("إضافة صنف للمخزون",field("name","اسم الصنف والموديل","text",{required:true,full:true})+
 field("category","التصنيف","select",{options:["إكسسوارات","شواحن وكابلات","شاشات","بطاريات","سوكتات وفلاتات","قطع غيار","أخرى"].map(s=>({value:s,label:s}))})+
 field("qty","الكمية","number",{value:1,required:true})+field("costPrice","سعر الشراء","number",{value:0})+
 field("sellingPrice","سعر البيع","number",{value:0})+field("notes","مكان التخزين / ملاحظات","text",{full:true}),
 async d=>{const id=key("INV");await api(`inventory/${id}`,"PUT",{id,...d,qty:Number(d.qty)||0,costPrice:Number(d.costPrice)||0,sellingPrice:Number(d.sellingPrice)||0})});
}
function addCash(){
 openForm("تسجيل حركة خزنة",field("type","نوع الحركة","select",{options:[{value:"income",label:"قبض / إيراد"},{value:"expense",label:"مصروف"}]})+
 field("amount","المبلغ بالجنيه","number",{required:true,value:0})+field("date","التاريخ","date",{value:today(),required:true})+
 field("category","التصنيف","select",{options:["صيانة","سوفت وير","مبيعات","قطع غيار","إيجار","كهرباء","مواصلات","مشتريات","أخرى"].map(s=>({value:s,label:s}))})+
 field("description","البيان","text",{required:true,full:true})+field("notes","ملاحظات","textarea",{full:true}),
 async d=>{const id=key("TX");await api(`management/transactions/${id}`,"PUT",{id,...d,amount:Number(d.amount)||0,createdAt:new Date().toISOString()})});
}
function addProject(){
 openForm("مشروع جديد",field("name","اسم المشروع / نوعه","text",{required:true})+field("client","اسم العميل")+
 field("phone","رقم الهاتف","tel")+field("status","الحالة","select",{options:["معاينة","مقايسة مرسلة","تم استلام مقدم","قيد التنفيذ","تم التسليم","ملغي"].map(s=>({value:s,label:s}))})+
 field("quote","قيمة المقايسة","number",{value:0})+field("deposit","المقدم المستلم","number",{value:0})+
 field("expenses","المصروفات حتى الآن","number",{value:0})+field("date","تاريخ التسجيل","date",{value:today()})+
 field("notes","تفاصيل المشروع","textarea",{full:true}),
 async d=>{const id=key("PRJ");await api(`management/projects/${id}`,"PUT",{id,...d,quote:Number(d.quote)||0,deposit:Number(d.deposit)||0,expenses:Number(d.expenses)||0})});
}
document.addEventListener("click",async e=>{
 const navBtn=e.target.closest("[data-page]");if(navBtn){nav(navBtn.dataset.page);return}
 const go=e.target.closest("[data-go]");if(go){nav(go.dataset.go);return}
 const act=e.target.closest("[data-action]");if(act){({repair:addRepair,stock:addStock,cash:addCash,project:addProject})[act.dataset.action]?.();return}
 const status=e.target.closest("[data-status]");if(status){const id=status.dataset.status,d=state.devices[id];if(!d)return;const states=["جاهز للصيانة","قيد الصيانة","انتهى (جاهز)","تم التسليم","قطع غير متوفرة"];const current=states.indexOf(d.status);const next=states[(current+1+states.length)%states.length];if(confirm(`تغيير حالة الجهاز إلى: ${next}؟`)){try{await api(`devices/${id}`,"PATCH",{status:next});toast("تم تحديث الحالة");await loadAll()}catch(err){toast(err.message,true)}}return}
 const qty=e.target.closest("[data-qty]");if(qty){const id=qty.dataset.qty,item=state.inventory[id],next=Math.max(0,(Number(item.qty)||0)+Number(qty.dataset.delta));try{await api(`inventory/${id}`,"PATCH",{qty:next});await loadAll()}catch(err){toast(err.message,true)}}
});
$("addRepairBtn").onclick=addRepair;$("quickAdd").onclick=addRepair;$("addStockBtn").onclick=addStock;$("addCashBtn").onclick=addCash;$("addProjectBtn").onclick=addProject;
$("modalClose").onclick=closeForm;$("modalCancel").onclick=closeForm;$("modalBackdrop").onclick=e=>{if(e.target===$("modalBackdrop"))closeForm()};
$("menuToggle").onclick=()=>$("sidebar").classList.toggle("open");$("refreshBtn").onclick=loadAll;
["repairSearch","repairStatus"].forEach(id=>$(id).addEventListener("input",renderRepairs));["stockSearch","stockFilter"].forEach(id=>$(id).addEventListener("input",renderInventory));["cashSearch","cashType"].forEach(id=>$(id).addEventListener("input",renderCash));$("clientSearch").addEventListener("input",renderClients);
$("todayLabel").textContent=new Date().toLocaleDateString("ar-EG",{weekday:"long",year:"numeric",month:"long",day:"numeric"});
loadAll();
if("serviceWorker" in navigator)window.addEventListener("load",()=>navigator.serviceWorker.register("./sw.js").catch(()=>{}));
})();