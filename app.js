(() => {
  const $ = id => document.getElementById(id);
  const money = n => `${Number(n || 0).toLocaleString('en-US',{maximumFractionDigits:2})} ج.م`;
  const today = () => new Date().toISOString().slice(0,10);
  const safe = v => String(v ?? '').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const values = obj => obj ? Object.entries(obj).map(([id,v])=>({...v,_id:v.id||id})) : [];
  const normalize = s => String(s||'').replace(/\s/g,'').toLowerCase();
  let db, devices=[], clients=[], payments=[], selected=null;

  function toast(msg){$('toast').textContent=msg;$('toast').classList.add('show');setTimeout(()=>$('toast').classList.remove('show'),2600)}
  function open(id){$(id).classList.add('show')}
  function close(id){$(id).classList.remove('show')}
  function clientKey(d){return normalize(d.phone||d.customerPhone)||normalize(d.name||d.customerName)||'unknown'}
  function groupClients(){
    const map={};
    devices.forEach(d=>{
      const name=d.name||d.customerName||d.clientName||'عميل بدون اسم';
      const phone=d.phone||d.customerPhone||d.clientPhone||'';
      const k=clientKey(d);
      if(!map[k])map[k]={key:k,name,phone,devices:[],notes:''};
      map[k].devices.push(d);
    });
    values(window.__clients||{}).forEach(c=>{
      const k=normalize(c.phone)||normalize(c.name);
      if(!map[k])map[k]={key:k,name:c.name||'عميل',phone:c.phone||'',devices:[],notes:c.notes||''};
      else map[k].notes=c.notes||map[k].notes;
    });
    return Object.values(map).map(c=>({...c, payments:payments.filter(p=>p.clientKey===c.key)}));
  }
  function paidFor(c,d){
    const old=Number(d.paid||d.paidAmount||d.advance||0);
    return old+c.payments.filter(p=>p.deviceId===d._id).reduce((s,p)=>s+Number(p.amount||0),0);
  }
  function totals(c){
    const cost=c.devices.reduce((s,d)=>s+Number(d.cost||d.totalCost||d.price||0),0);
    const paid=c.devices.reduce((s,d)=>s+paidFor(c,d),0);
    return {cost,paid,debt:Math.max(0,cost-paid)};
  }
  function render(){
    clients=groupClients();
    $('totalClients').textContent=clients.length;
    $('totalDevices').textContent=devices.length;
    $('totalDebt').textContent=money(clients.reduce((s,c)=>s+totals(c).debt,0));
    const q=$('searchInput').value.trim().toLowerCase();
    const filtered=clients.filter(c=>(c.name+' '+c.phone+' '+c.devices.map(d=>[d.serialNumber,d.serial,d.imei,d.imei1,d.imei2,d.type,d.model].join(' ')).join(' ')).toLowerCase().includes(q));
    $('clientList').innerHTML=filtered.length?filtered.map(c=>{
      const t=totals(c),count=c.devices.length;
      return `<article class="client-card" data-open-client="${safe(c.key)}"><div class="client-main"><div class="avatar">${safe(c.name.trim().charAt(0)||'ع')}</div><div><div class="client-name">${safe(c.name)}</div><div class="client-phone">${safe(c.phone||'لا يوجد رقم هاتف')}</div><div class="client-meta"><span>▣ ${count} جهاز</span><span>التكلفة ${money(t.cost)}</span><span>المدفوع ${money(t.paid)}</span></div></div></div><div class="client-balance"><small>المتبقي عليه</small><b class="${t.debt?'':'clear'}">${money(t.debt)}</b><span class="arrow">←</span></div></article>`;
    }).join(''):'<div class="empty">لا توجد نتائج مطابقة. أضف عميلاً جديداً أو غيّر البحث.</div>';
  }
  function openDetails(key){
    selected=clients.find(c=>c.key===key);if(!selected)return;
    const t=totals(selected);
    $('detailName').textContent=selected.name;
    $('detailPhone').textContent=selected.phone||'لا يوجد رقم هاتف';
    $('detailSummary').innerHTML=`<div class="money-box"><span>إجمالي التكلفة</span><b>${money(t.cost)}</b></div><div class="money-box paid"><span>إجمالي المدفوع</span><b>${money(t.paid)}</b></div><div class="money-box debt"><span>المتبقي على العميل</span><b>${money(t.debt)}</b></div>`;
    $('detailDevices').innerHTML=selected.devices.length?selected.devices.map(d=>{
      const cost=Number(d.cost||d.totalCost||d.price||0),paid=paidFor(selected,d),remaining=Math.max(0,cost-paid);
      return `<article class="device-card"><div class="device-head"><h4>${safe(d.type||d.model||d.device||'جهاز غير محدد')}</h4><span class="status">${safe(d.status||d.state||'مسجل')}</span></div><div class="device-grid">
      <div><small>Serial Number / S/N</small><b>${safe(d.serialNumber||d.serial||'—')}</b></div>
      <div><small>IMEI 1</small><b>${safe(d.imei1||d.imei||'—')}</b></div>
      <div><small>IMEI 2</small><b>${safe(d.imei2||'—')}</b></div>
      <div><small>تاريخ الاستلام</small><b>${safe(d.receiveDate||d.receivedAt||d.createdAt||'—')}</b></div>
      <div><small>موعد التسليم</small><b>${safe(d.deliveryDate||d.expectedDelivery||'—')}</b></div>
      <div><small>تاريخ التسليم الفعلي</small><b>${safe(d.actualDeliveryDate||d.deliveredAt||'—')}</b></div>
      <div><small>تكلفة الصيانة</small><b>${money(cost)}</b></div>
      <div><small>المدفوع</small><b style="color:var(--green)">${money(paid)}</b></div>
      <div><small>المتبقي</small><b style="color:var(--red)">${money(remaining)}</b></div></div>
      <p class="device-notes"><b>العطل:</b> ${safe(d.fault||d.problem||'—')}　 <b>ملاحظات:</b> ${safe(d.notes||'—')}</p></article>`;
    }).join(''):'<div class="empty">لا توجد أجهزة مسجلة لهذا العميل حتى الآن.</div>';
    const rows=selected.payments.slice().sort((a,b)=>(b.date||'').localeCompare(a.date||''));
    $('detailPayments').innerHTML=rows.length?rows.map(p=>`<div class="payment-row"><span>${safe(p.date||'')} · ${safe(p.method||'نقدي')}<br><small>${safe(p.deviceType||'دفعة عميل')} ${p.serialNumber?'· '+safe(p.serialNumber):''}</small></span><b>${money(p.amount)}</b></div>`):'<div class="empty">لا توجد دفعات إضافية مسجلة.</div>';
    open('detailModal');
  }
  async function load(){
    try{
      if(!window.firebaseConfig||!window.firebaseConfig.apiKey||window.firebaseConfig.apiKey.includes('ضع_'))throw new Error('أكمل إعدادات Firebase في firebase-config.js أولاً');
      if(!firebase.apps.length)firebase.initializeApp(window.firebaseConfig);
      db=firebase.database();
      $('connection').textContent='متصل بقاعدة البيانات';
      const [d,c,p]=await Promise.all([db.ref('devices').get(),db.ref('management/clients').get(),db.ref('management/clientPayments').get()]);
      devices=values(d.val());window.__clients=c.val()||{};payments=values(p.val());
      render();
    }catch(e){$('connection').textContent='تعذر الاتصال: '+e.message;$('clientList').innerHTML='<div class="empty">راجع إعدادات Firebase وقواعد صلاحيات Realtime Database ثم اضغط تحديث البيانات.</div>'}
  }
  $('addClientBtn').onclick=()=>open('clientModal');
  $('refreshBtn').onclick=load;
  $('searchInput').addEventListener('input',render);
  $('clientList').addEventListener('click',e=>{const card=e.target.closest('[data-open-client]');if(card)openDetails(card.dataset.openClient)});
  document.querySelectorAll('[data-close]').forEach(b=>b.onclick=()=>close(b.dataset.close));
  document.querySelectorAll('.modal-layer').forEach(layer=>layer.addEventListener('click',e=>{if(e.target===layer)close(layer.id)}));
  $('clientForm').onsubmit=async e=>{
    e.preventDefault();const data=Object.fromEntries(new FormData(e.target));
    try{
      if(!db)throw new Error('قاعدة البيانات غير متصلة');
      const id=db.ref('management/clients').push().key;
      await db.ref('management/clients/'+id).set({...data,createdAt:new Date().toISOString()});
      e.target.reset();close('clientModal');toast('تم حفظ العميل');await load();
    }catch(err){toast(err.message)}
  };
  $('addPaymentBtn').onclick=()=>{
    if(!selected)return;
    $('paymentDevice').innerHTML=selected.devices.map(d=>`<option value="${safe(d._id)}">${safe(d.type||d.model||'جهاز')} · S/N ${safe(d.serialNumber||d.serial||'—')}</option>`).join('');
    if(!selected.devices.length){toast('لا يوجد جهاز لربط الدفعة به');return}
    $('paymentForm').elements.date.value=today();close('detailModal');open('paymentModal');
  };
  $('paymentForm').onsubmit=async e=>{
    e.preventDefault();if(!selected||!db)return;
    const data=Object.fromEntries(new FormData(e.target)),amount=Number(data.amount);
    if(!(amount>0)){toast('اكتب مبلغاً صحيحاً');return}
    const device=selected.devices.find(d=>d._id===data.deviceId);
    const id=db.ref('management/clientPayments').push().key;
    const payment={id,clientKey:selected.key,clientName:selected.name,phone:selected.phone,deviceId:data.deviceId,deviceType:device?.type||device?.model||'',serialNumber:device?.serialNumber||device?.serial||'',amount,date:data.date,method:data.method,notes:data.notes||'',createdAt:new Date().toISOString()};
    try{
      await db.ref('management/clientPayments/'+id).set(payment);
      // Mirror payment into transactions for existing finance reports, without changing the device record.
      const txId=db.ref('management/transactions').push().key;
      await db.ref('management/transactions/'+txId).set({id:txId,type:'income',amount,date:data.date,category:'دفعة عميل',description:`دفعة من ${selected.name} - ${payment.deviceType}`,clientKey:selected.key,deviceId:data.deviceId,notes:data.notes||'',createdAt:payment.createdAt});
      close('paymentModal');e.target.reset();toast('تم تسجيل الدفعة وتحديث الحساب');await load();openDetails(selected.key);
    }catch(err){toast('تعذر حفظ الدفعة: '+err.message)}
  };
  $('printBtn').onclick=()=>window.print();
  load();
})();