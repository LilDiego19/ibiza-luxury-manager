(() => {
  "use strict";
  const M=window.ILM,$=s=>document.querySelector(s),screen=$("#screen"),dialog=$("#dialog"),notice=$("#notice");
  const sprint3=false,key="ibiza-luxury-manager-fase4-v1";
  let db,loadError="",page="inicio",selected="",draft=null,saveBusy=false,noticeTimer=null;
  const e=v=>String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const euro=v=>new Intl.NumberFormat("es-ES",{style:"currency",currency:"EUR"}).format(v);
  const date=v=>v?new Date(v+"T12:00:00").toLocaleDateString("es-ES"):"—";
  const cBy=id=>db.clients.find(c=>c.id===id),pBy=id=>db.projects.find(p=>p.id===id),qBy=id=>db.quotes.find(q=>q.id===id),fBy=id=>db.invoices.find(f=>f.id===id);
  const qClient=q=>cBy(pBy(q.project)?.client)?.name||"—",qProject=q=>pBy(q.project)?.name||"—",fv=f=>M.total(qBy(f.quote).lines,qBy(f.quote).vat).total;
  try{db=sprint3?M.seed():M.load(localStorage,key)}catch(err){db=M.seed();loadError="No se pudo leer el almacenamiento. Se muestran datos de ejemplo; comprueba el almacenamiento antes de guardar."}
  if(sprint3)document.body.classList.add("sprint3");
  $("#version-link").textContent="Ver versión Sprint 3";$("#version-link").href="https://lildiego19.github.io/ibiza-luxury-manager/";
  $("#demo-note").innerHTML=sprint3?'Prototipo Sprint 3 · IA simulada y datos ficticios. Los cambios se pierden al recargar. <a href="./">Ver aplicación operativa</a>':'Fase 4 · Los datos se guardan en este navegador. Usa solo datos ficticios. <a href="https://lildiego19.github.io/ibiza-luxury-manager/">Ver Sprint 3</a>';
  const icons={
    inicio:'<rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/><rect x="14" y="14" width="7" height="7"/>',
    clientes:'<circle cx="12" cy="7" r="4"/><path d="M4 21v-2a8 8 0 0 1 16 0v2"/>',
    proyectos:'<rect x="4" y="3" width="16" height="18"/><path d="M8 7h2m4 0h2M8 12h2m4 0h2m-6 9v-5h4v5"/>',
    presupuestos:'<path d="M6 3h9l4 4v14H6zM14 3v5h5M9 12h6m-6 4h6"/>',
    facturas:'<path d="M5 3h14v18l-3-2-4 2-4-2-3 2zM8 8h8m-8 4h8m-8 4h5"/>',
    archivo:'<rect x="3" y="3" width="18" height="5"/><path d="M5 8v13h14V8m-9 5h4"/>'};
  const nav=[["inicio","Inicio"],["clientes","Clientes"],["proyectos","Proyectos"],["presupuestos","Presupuestos"],["facturas","Facturas"],["archivo","Archivo"]];
  const parent={cliente:"clientes",proyecto:"proyectos",editor:"presupuestos",factura:"facturas",informe:"archivo"};
  const button=(label,act,id="",cls="secondary",extra="")=>'<button type="button" class="button '+cls+'" data-act="'+e(act)+'" data-id="'+e(id)+'" '+extra+'>'+e(label)+'</button>';
  const panel=(name,body,action="",cls="")=>'<section class="panel '+cls+'"><header class="panel-head"><h2>'+e(name)+'</h2>'+action+'</header>'+body+'</section>';
  const head=(title,sub,act="")=>'<header class="page-head"><div><h1>'+e(title)+'</h1><p class="sub">'+e(sub)+'</p></div>'+act+'</header>';
  const back=page=>'<button type="button" class="back" data-act="go" data-id="'+page+'">‹ Volver a '+nav.find(n=>n[0]===page)[1]+'</button>';
  const stateClass=s=>/Cobrada|Aprobado|Finalizado|Archivado/.test(s)?"ok":/Rechazado/.test(s)?"bad":/Pendiente/.test(s)?"pending":"";
  const status=s=>'<span class="status '+stateClass(s)+'">'+e(s)+'</span>';
  const empty=(txt,act="")=>'<div class="empty">'+e(txt)+(act?'<div class="actions">'+act+'</div>':'')+'</div>';
  const record=(title,sub,st,act,id,amount)=>'<div class="record '+(amount!==undefined?"has-amount":"")+'"><div><strong>'+e(title)+'</strong><small>'+e(sub)+'</small></div>'+(amount!==undefined?'<span class="money">'+e(euro(amount))+'</span>':'')+status(st)+button("Ver",act,id,"small secondary")+'</div>';
  const field=(label,name,value="",type="text",required=false,extra="")=>'<label class="field"><span>'+e(label)+'</span><input name="'+name+'" type="'+type+'" value="'+e(value)+'" '+(required?"required ":"")+extra+'></label>';
  const select=(label,name,opts,val,required=false)=>'<label class="field"><span>'+e(label)+'</span><select name="'+name+'" '+(required?"required":"")+'>'+opts.map(o=>'<option value="'+e(o[0])+'" '+(o[0]===String(val)?"selected":"")+'>'+e(o[1])+'</option>').join("")+'</select></label>';
  const textArea=(label,name,value="",extra="")=>'<label class="field"><span>'+e(label)+'</span><textarea name="'+name+'" '+extra+'>'+e(value)+'</textarea></label>';
  const formEnd=label=>'<div id="form-message" class="form-message" role="alert"></div><div class="actions"><button type="submit" class="button primary">'+e(label)+'</button></div>';
  function notify(msg,error=false){clearTimeout(noticeTimer);notice.textContent=msg;notice.className="show"+(error?" error":"");noticeTimer=setTimeout(()=>notice.className="",4500)}
  function error(msg){const el=$("#form-message");if(el)el.textContent=msg;notify(msg,true)}
  function confirm(title,body,label,cb){
    dialog.innerHTML='<h2>'+e(title)+'</h2><p>'+e(body)+'</p><div class="actions"><button class="button secondary" id="cancel">Cancelar</button><button class="button primary" id="accept">'+e(label)+'</button></div>';
    dialog.showModal();$("#cancel").onclick=()=>dialog.close();$("#accept").onclick=()=>{dialog.close();cb()};
  }
  async function persist(next,success,after,buttonEl){
    if(saveBusy)return;saveBusy=true;
    if(buttonEl){buttonEl.disabled=true;buttonEl.textContent="Guardando…"}
    notify("Guardando…"); 
    try{
      // Allow visible feedback. The success is emitted only after the storage read-back.
      await new Promise(r=>setTimeout(r,220));
      if(!sprint3)M.save(localStorage,key,next);
      db=next;loadError="";notify(success+(sprint3?" · Solo sesión de prototipo":""));
      if(after)after();
    }catch(err){error("No se pudo guardar. Tus cambios siguen en el formulario; vuelve a intentarlo.")}
    finally{saveBusy=false;if(buttonEl?.isConnected){buttonEl.disabled=false;buttonEl.textContent="Guardar"}}
  }
  function go(next,id=""){
    page=next;selected=id;draft=null;render();window.scrollTo({top:0,behavior:"instant"});
  }
  function makeNav(){
    $("#nav").innerHTML=nav.map(([id,label])=>'<button data-act="go" data-id="'+id+'" '+((parent[page]||page)===id?'aria-current="page"':'')+'><span class="nav-icon"><svg viewBox="0 0 24 24" aria-hidden="true">'+icons[id]+'</svg></span>'+e(label)+'</button>').join("");
  }
  function dashboard(){
    const pending=db.quotes.filter(q=>q.status==="Pendiente de aprobación"),unpaid=db.invoices.filter(f=>f.status==="Pendiente de cobro"),active=db.projects.filter(p=>p.status!=="Finalizado"),month=M.now().slice(0,7);
    const metric=(label,value,goTo)=>'<button class="metric" data-act="go" data-id="'+goTo+'"><span>'+e(label)+'</span><strong>'+e(value)+'</strong></button>';
    const pend=pending.map(q=>record(q.id+" · "+q.title,qClient(q),q.status,"editor",q.id,M.total(q.lines,q.vat).total)).concat(unpaid.map(f=>record(f.id+" · "+qBy(f.quote).title,qClient(qBy(f.quote)),f.status,"factura",f.id,fv(f))));
    return head("Inicio","Consulta el estado de tu empresa.",button("+ Nuevo presupuesto","editor","","primary"))+
      '<div class="metrics">'+metric("Obras activas",active.length,"proyectos")+metric("Presupuestos pendientes",pending.length,"presupuestos")+metric("Total facturado",euro(db.invoices.reduce((s,f)=>s+fv(f),0)),"facturas")+metric("Pendiente de cobro",euro(unpaid.reduce((s,f)=>s+fv(f),0)),"facturas")+'</div>'+
      '<div class="dashboard-grid">'+panel("Requiere tu atención",pend.length?pend.slice(0,5).join(""):empty("No tienes asuntos pendientes."),"","attention")+panel("Proyectos activos",active.length?active.slice(0,5).map(p=>record(p.name,cBy(p.client)?.name+" · "+p.id,p.status,"proyecto",p.id)).join(""):empty("Todavía no hay obras activas."),button("Ver todos","go","proyectos","small secondary"))+'</div>'+
      '<div style="height:18px"></div>'+panel("Accesos rápidos",'<div class="quick">'+button("+ Nuevo cliente","cliente")+button("+ Nuevo proyecto","proyecto")+button("Ver archivo","go","archivo")+'</div>');
  }
  const listConfig={
    clientes:{title:"Clientes",sub:"Busca por nombre, empresa o referencia.",cta:"+ Nuevo cliente",act:"cliente",filter:"Tipo",opts:["Particular","Empresa"],data:()=>db.clients.map(c=>({id:c.id,title:c.name,sub:c.id+" · "+c.location,st:c.type,search:c.name+" "+c.id+" "+c.contact+" "+c.location,act:"cliente"}))},
    proyectos:{title:"Proyectos",sub:"Consulta el estado y los documentos de cada obra.",cta:"+ Nuevo proyecto",act:"proyecto",filter:"Estado",opts:["Presupuesto pendiente","En ejecución","Finalizado"],data:()=>db.projects.map(p=>({id:p.id,title:p.name,sub:p.id+" · "+cBy(p.client)?.name+" · "+p.location,st:p.status,search:p.name+" "+p.id+" "+cBy(p.client)?.name,act:"proyecto"}))},
    presupuestos:{title:"Presupuestos",sub:"Consulta, revisa y gestiona el histórico de presupuestos.",cta:"+ Nuevo presupuesto",act:"editor",filter:"Estado",opts:["Borrador","Pendiente de aprobación","Aprobado","Rechazado"],data:()=>db.quotes.slice().reverse().map(q=>({id:q.id,title:q.id+" · "+q.title,sub:qClient(q)+" · "+date(q.date),st:q.status,search:q.id+" "+q.title+" "+qClient(q)+" "+qProject(q),act:"editor",amount:M.total(q.lines,q.vat).total}))},
    facturas:{title:"Facturas",sub:"Controla las facturas generadas y el estado de sus cobros.",cta:"Presupuestos aprobados",act:"eligible",filter:"Estado",opts:["Pendiente de cobro","Cobrada"],data:()=>db.invoices.slice().reverse().map(f=>({id:f.id,title:f.id+" · "+qBy(f.quote).title,sub:qClient(qBy(f.quote))+" · "+date(f.date),st:f.status,search:f.id+" "+qClient(qBy(f.quote))+" "+qBy(f.quote).title,act:"factura",amount:fv(f)}))}
  };
  function list(p){
    const l=listConfig[p],data=l.data();
    return head(l.title,l.sub,button(l.cta,l.act,"","primary"))+'<div class="filters"><label class="field"><span>Buscar</span><input id="search" placeholder="Número, cliente o nombre" type="search"></label><label class="field"><span>'+l.filter+'</span><select id="filter"><option value="">Todos</option>'+l.opts.map(s=>'<option>'+e(s)+'</option>').join("")+'</select></label></div>'+panel("Histórico",'<div id="results">'+renderList(data)+'</div>','<span id="count" class="sub">'+data.length+' registros</span>');
  }
  const normalize=s=>String(s).toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"").trim();
  function renderList(data){return data.length?data.map(r=>record(r.title,r.sub,r.st,r.act,r.id,r.amount)).join(""):empty("No hay registros que coincidan. Cambia la búsqueda o el filtro.")}
  function client(){
    const c=cBy(selected);
    return back("clientes")+head(c?c.name:"Nuevo cliente",c?c.id:"Introduce solo los datos necesarios.")+
      '<form id="client-form">'+panel("Datos del cliente",'<div class="two">'+field("Nombre o razón social","name",c?.name,"text",true,'maxlength="160"')+select("Tipo de cliente","type",[["Particular","Particular"],["Empresa","Empresa"]],c?.type||"Particular")+field("Correo o contacto","contact",c?.contact)+field("Localidad","location",c?.location)+'</div><div style="margin-top:15px">'+textArea("Observaciones","note",c?.note)+'</div>'+formEnd("Guardar cliente"))+'</form>'+
      (c?panel("Proyectos del cliente",db.projects.filter(p=>p.client===c.id).map(p=>record(p.name,p.id,p.status,"proyecto",p.id)).join("")||empty("Sin proyectos todavía."),button("+ Nuevo proyecto","new-project",c.id,"small secondary")):"");
  }
  function project(){
    const p=pBy(selected);
    return back("proyectos")+head(p?p.name:"Nuevo proyecto",p?p.id:"Vincula la obra a un cliente.",p?button("+ Nuevo presupuesto","new-quote",p.id,"primary"):"")+
      '<form id="project-form">'+panel("Datos del proyecto",'<div class="two">'+field("Nombre de la obra","name",p?.name,"text",true,'maxlength="180"')+select("Cliente","client",[["","Seleccionar cliente"],...db.clients.map(c=>[c.id,c.name])],p?.client||draft?.client||"",true)+field("Ubicación","location",p?.location)+select("Estado","status",["Presupuesto pendiente","En ejecución","Finalizado"].map(s=>[s,s]),p?.status||"Presupuesto pendiente")+'</div><div style="margin-top:15px">'+textArea("Descripción","note",p?.note)+'</div>'+formEnd("Guardar proyecto"))+'</form>'+
      (p?panel("Presupuestos vinculados",db.quotes.filter(q=>q.project===p.id).map(q=>record(q.id+" · "+q.title,date(q.date),q.status,"editor",q.id,M.total(q.lines,q.vat).total)).join("")||empty("Todavía no hay presupuestos."))+panel("Facturas vinculadas",db.invoices.filter(f=>qBy(f.quote)?.project===p.id).map(f=>record(f.id,qBy(f.quote).title,f.status,"factura",f.id,fv(f))).join("")||empty("Sin facturas vinculadas.")):"");
  }
  function createDraft(project=""){return {id:"",project,title:project?pBy(project)?.name||"":"",date:M.now(),validity:"30 días",vat:21,status:"Borrador",lines:[{description:"",qty:1,unit:"ud",price:0}],reportName:"",reportText:""}}
  function partRows(){
    return draft.lines.map((l,i)=>'<div class="part-line" data-line="'+i+'"><label>Concepto<input data-part="description" value="'+e(l.description)+'" aria-label="Concepto '+(i+1)+'" required></label><label>Cantidad<input data-part="qty" type="number" min="0.01" step="0.01" value="'+e(l.qty)+'" aria-label="Cantidad '+(i+1)+'" required></label><label>Unidad<input data-part="unit" value="'+e(l.unit)+'" aria-label="Unidad '+(i+1)+'"></label><label>Precio unitario (€)<input data-part="price" type="number" min="0" step="0.01" value="'+e(l.price)+'" aria-label="Precio '+(i+1)+'" required></label><span class="end" data-line-total="'+i+'">'+e(euro(M.round(l.qty*l.price)))+'</span><button class="remove" type="button" data-act="remove-line" data-id="'+i+'" aria-label="Quitar partida '+(i+1)+'">×</button></div>').join("");
  }
  function totals(q){const t=M.total(q.lines,q.vat);return '<div class="total-row"><span>Base imponible</span><b>'+e(euro(t.base))+'</b></div><div class="total-row"><span>IVA ('+e(q.vat)+' %)</span><b>'+e(euro(t.tax))+'</b></div><div class="total-row final"><span>Total</span><span>'+e(euro(t.total))+'</span></div>';}
  function documentSummary(q,title,dateStr){
    return '<div class="document"><div class="page-head"><div><h2>'+e(title)+'</h2><p class="sub">Documento de demostración · '+e(date(dateStr))+'</p></div></div><p><strong>Cliente:</strong> '+e(qClient(q))+'</p><p><strong>Obra:</strong> '+e(qProject(q))+'</p><table><thead><tr><th>Concepto</th><th>Cant.</th><th>Precio</th><th>Importe</th></tr></thead><tbody>'+q.lines.map(l=>'<tr><td>'+e(l.description)+'</td><td>'+e(l.qty+" "+l.unit)+'</td><td>'+e(euro(l.price))+'</td><td>'+e(euro(M.round(l.qty*l.price)))+'</td></tr>').join("")+'</tbody></table><div class="totals">'+totals(q)+'</div></div>';
  }
  function editor(){
    const existing=qBy(selected);
    if(existing&&existing.status!=="Borrador"){
      const f=db.invoices.find(f=>f.quote===existing.id);
      let actions="";
      if(existing.status==="Pendiente de aprobación")actions=button("Registrar aprobación","approve",existing.id,"primary")+button("Registrar rechazo","reject",existing.id,"secondary")+button("Volver a borrador","reopen",existing.id,"secondary");
      else if(existing.status==="Aprobado")actions=f?button("Ver factura","factura",f.id,"primary"):button("Generar factura","make-invoice",existing.id,"primary");
      else if(existing.status==="Rechazado")actions=button("Revisar presupuesto","reopen",existing.id,"primary");
      return back("presupuestos")+head(existing.id+" · "+existing.title,existing.status,button("Imprimir / guardar PDF","print","","secondary"))+
        panel("Estado del presupuesto",status(existing.status)+'<p class="sub" style="margin-top:10px">Validez: '+e(existing.validity)+'. El estado representa una aprobación registrada manualmente.</p><div class="actions left-actions">'+actions+'</div>')+panel("Presupuesto",documentSummary(existing,existing.id,existing.date));
    }
    if(!draft)draft=existing?M.clone(existing):createDraft();
    return back("presupuestos")+head(existing?existing.id:"Nuevo presupuesto",existing?"Revisa y modifica el borrador.":"Genera, revisa y guarda un presupuesto.")+
      '<form id="quote-form">'+panel("Datos del presupuesto",'<div class="two">'+select("Proyecto","project",[["","Seleccionar proyecto"],...db.projects.map(p=>[p.id,p.name+" · "+cBy(p.client)?.name])],draft.project,true)+field("Título del presupuesto","title",draft.title,"text",true,'maxlength="180"')+field("Fecha","date",draft.date,"date",true)+field("Validez","validity",draft.validity,"text",true)+'</div>')+
      panel("Informe de obra",'<p class="sub">'+(sprint3?"Simulación de IA: respuesta de ejemplo que puede editarse.":"Asistente de importación: interpreta un informe estructurado. La IA generativa real queda fuera de este alcance.")+'</p><div class="note">Formato de cada línea: concepto; cantidad; unidad; precio. Puedes pegar el informe, cargar un TXT o usar un ejemplo.</div><label class="field"><span>Adjuntar informe (.txt)</span><input class="file-input" type="file" id="report-file" accept=".txt,text/plain"></label><div style="margin-top:12px">'+textArea("Contenido del informe","reportText",draft.reportText,'placeholder="Ejemplo: Pintura interior; 40; m²; 24"')+'</div><div class="actions left-actions">'+button("Usar informe de ejemplo","example","","secondary")+button(sprint3?"Generar propuesta con IA simulada":"Importar partidas del informe","generate","","primary")+'</div><div id="ai-feedback" aria-live="polite"></div>')+
      panel("Revisar partidas",'<div id="part-lines">'+partRows()+'</div><div class="actions left-actions">'+button("+ Añadir partida","add-line","","secondary")+'</div><div style="margin-top:20px;max-width:220px">'+field("IVA (%)","vat",draft.vat,"number",true,'min="0" max="100" step="0.01"')+'</div><div class="totals" id="totals">'+totals(draft)+'</div><div id="form-message" class="form-message" role="alert"></div><div class="actions">'+button("Cancelar","go","presupuestos","secondary")+'<button class="button secondary" name="intent" value="draft" type="submit">Guardar borrador</button><button class="button primary" name="intent" value="pending" type="submit">Guardar y marcar pendiente</button></div>')+'</form>';
  }
  function invoice(){
    const f=fBy(selected);if(!f)return head("Factura no disponible","Vuelve al listado.",button("Ver facturas","go","facturas","primary"));
    const q=qBy(f.quote);
    return back("facturas")+head(f.id,q.title,button("Imprimir / guardar PDF","print","","secondary"))+
      panel("Seguimiento del cobro",'<div class="meta"><div><span>Estado</span>'+status(f.status)+'</div><div><span>Total de factura</span><strong style="font-size:25px">'+e(euro(fv(f)))+'</strong></div><div><span>Cliente</span><strong>'+e(qClient(q))+'</strong></div><div><span>Presupuesto de origen</span>'+button(q.id,"editor",q.id,"small secondary")+'</div><div><span>Fecha de emisión</span><strong>'+e(date(f.date))+'</strong></div><div><span>Fecha de cobro</span><strong>'+e(date(f.paidDate))+'</strong></div></div>'+(f.status==="Pendiente de cobro"?'<div class="actions">'+button("Registrar cobro","pay",f.id,"primary")+'</div>':""))+panel("Factura de demostración",documentSummary(q,f.id,f.date));
  }
  function archivePage(){
    const items=M.archive(db),clients=[...new Set(items.map(i=>i.client))];
    return head("Archivo","Todos los documentos vinculados, sin duplicarlos.")+
      '<div class="filters archive"><label class="field"><span>Buscar documento</span><input id="search" type="search" placeholder="Número, obra o cliente"></label><label class="field"><span>Tipo</span><select id="filter"><option value="">Todos</option><option>Presupuesto</option><option>Factura</option><option>Informe</option></select></label><label class="field"><span>Cliente</span><select id="client-filter"><option value="">Todos</option>'+clients.map(c=>'<option>'+e(c)+'</option>').join("")+'</select></label></div>'+panel("Documentos",'<div id="results">'+renderArchive(items)+'</div>','<span class="sub" id="count">'+items.length+' documentos</span>');
  }
  const renderArchive=items=>items.length?items.map(i=>record(i.id+" · "+(i.name||i.type),i.project+" · "+i.client+" · "+date(i.date),i.type,i.type==="Presupuesto"?"editor":i.type==="Factura"?"factura":"informe",i.target)).join(""):empty("No se encontraron documentos con estos filtros.");
  function informe(){const q=qBy(selected);return back("archivo")+head(q?.reportName||"Informe de obra",q?qProject(q):"",button("Descargar TXT","download-report",selected,"primary"))+panel("Contenido",'<pre style="white-space:pre-wrap;overflow-wrap:anywhere;font:inherit">'+e(q?.reportText||"Informe no disponible.")+'</pre>');}
  function bindFilters(){
    const search=$("#search"),filter=$("#filter"),client=$("#client-filter");
    if(!search)return;
    const update=()=>{
      const s=normalize(search.value),f=filter.value;
      if(page==="archivo"){const result=M.archive(db).filter(i=>normalize([i.id,i.project,i.client,i.name,i.type].join(" ")).includes(s)&&(!f||i.type===f)&&(!client.value||i.client===client.value));$("#results").innerHTML=renderArchive(result);$("#count").textContent=result.length+" documentos"}
      else{const result=listConfig[page].data().filter(x=>normalize(x.search).includes(s)&&(!f||x.st===f));$("#results").innerHTML=renderList(result);$("#count").textContent=result.length+" registros"}
    };
    search.addEventListener("input",update);filter.addEventListener("change",update);client?.addEventListener("change",update);
  }
  function syncDraft(){const f=$("#quote-form");if(!f)return;const data=new FormData(f);["project","title","date","validity","reportText"].forEach(n=>draft[n]=String(data.get(n)||""));draft.vat=Number(data.get("vat"));document.querySelectorAll("[data-line]").forEach(row=>{const idx=Number(row.dataset.line);row.querySelectorAll("[data-part]").forEach(inp=>draft.lines[idx][inp.dataset.part]=["qty","price"].includes(inp.dataset.part)?Number(inp.value):inp.value)});}
  function updateTotals(){if(!$("#totals"))return;$("#totals").innerHTML=totals(draft);draft.lines.forEach((l,i)=>{const el=document.querySelector('[data-line-total="'+i+'"]');if(el)el.textContent=euro(M.round(l.qty*l.price))})}
  function render(){
    makeNav();screen.innerHTML=page==="inicio"?dashboard():listConfig[page]?list(page):page==="cliente"?client():page==="proyecto"?project():page==="editor"?editor():page==="factura"?invoice():page==="archivo"?archivePage():informe();
    if(loadError)screen.insertAdjacentHTML("afterbegin",'<div class="note" role="alert">'+e(loadError)+'</div>');
    bindFilters();
    $("#client-form")?.addEventListener("submit",ev=>{ev.preventDefault();const f=new FormData(ev.target),next=M.clone(db),c={id:selected||M.id("CLI",next.clients),name:String(f.get("name")).trim(),type:f.get("type"),contact:f.get("contact"),location:f.get("location"),note:f.get("note")};if(!c.name)return error("Introduce el nombre del cliente.");const idx=next.clients.findIndex(x=>x.id===c.id);if(idx<0)next.clients.push(c);else next.clients[idx]=c;persist(next,"Cliente guardado correctamente",()=>go("cliente",c.id),ev.submitter)});
    $("#project-form")?.addEventListener("submit",ev=>{ev.preventDefault();const f=new FormData(ev.target),next=M.clone(db),p={id:selected||M.id("PR",next.projects),name:String(f.get("name")).trim(),client:f.get("client"),location:f.get("location"),status:f.get("status"),note:f.get("note")};if(!p.name||!cBy(p.client))return error("Completa nombre y cliente.");const idx=next.projects.findIndex(x=>x.id===p.id);if(idx<0)next.projects.push(p);else{if(next.quotes.some(q=>q.project===p.id)&&next.projects[idx].client!==p.client)return error("No se cambia el cliente de una obra con presupuestos; conserva la trazabilidad.");next.projects[idx]=p}persist(next,"Proyecto guardado correctamente",()=>go("proyecto",p.id),ev.submitter)});
    const qForm=$("#quote-form");
    if(qForm){
      qForm.addEventListener("input",()=>{syncDraft();updateTotals()});
      qForm.addEventListener("submit",ev=>{ev.preventDefault();syncDraft();const q=M.clone(draft),next=M.clone(db),msg=M.validateQuote(q,db);if(msg)return error(msg);q.id=q.id||M.id("PRE",next.quotes);q.status=ev.submitter?.value==="pending"?"Pendiente de aprobación":"Borrador";if(q.reportText&&!q.reportName)q.reportName="Informe "+q.id+".txt";const i=next.quotes.findIndex(x=>x.id===q.id);if(i<0)next.quotes.push(q);else next.quotes[i]=q;const run=()=>persist(next,"Presupuesto "+q.id+" guardado correctamente",()=>go("editor",q.id),ev.submitter);if(q.status==="Pendiente de aprobación")confirm("Confirmar revisión","El presupuesto quedará pendiente de aprobación. No se enviará ningún documento automáticamente.","Confirmar presupuesto",run);else run()});
      $("#report-file").addEventListener("change",async ev=>{const file=ev.target.files[0];if(!file)return;if(file.size>500000){return error("El informe supera 500 KB. Pega el contenido relevante o usa un TXT menor.")}try{const txt=await file.text();draft.reportName=file.name;draft.reportText=txt;qForm.elements.reportText.value=txt;notify("Informe cargado. Revisa el contenido.")}catch(err){error("No se pudo leer el informe. Puedes pegarlo manualmente.")}});
    }
  }
  function setQuoteStatus(id,state){const next=M.clone(db),q=next.quotes.find(q=>q.id===id);if(!q||db.invoices.some(f=>f.quote===id))return error("El presupuesto ya está facturado y no puede modificarse.");q.status=state;persist(next,"Estado actualizado: "+state,()=>go("editor",id));}
  document.addEventListener("click",ev=>{
    const b=ev.target.closest("button[data-act]");if(!b||saveBusy)return;const a=b.dataset.act,id=b.dataset.id;
    if(a==="go")go(id);
    else if(["cliente","proyecto","editor","factura","informe"].includes(a))go(a,id);
    else if(a==="new-project"){page="proyecto";selected="";draft={client:id};render();window.scrollTo(0,0)}
    else if(a==="new-quote"){page="editor";selected="";draft=createDraft(id);render();window.scrollTo(0,0)}
    else if(a==="add-line"){syncDraft();draft.lines.push({description:"",qty:1,unit:"ud",price:0});$("#part-lines").innerHTML=partRows();updateTotals()}
    else if(a==="remove-line"){syncDraft();draft.lines.splice(Number(id),1);$("#part-lines").innerHTML=partRows();updateTotals()}
    else if(a==="example"){syncDraft();draft.reportText=M.report;draft.reportName="Informe de ejemplo.txt";$("#quote-form").elements.reportText.value=M.report;notify("Informe de ejemplo cargado.")}
    else if(a==="generate"){
      syncDraft();const text=draft.reportText,feedback=$("#ai-feedback");if(!text.trim()){feedback.innerHTML='<p class="form-message" role="alert">Añade el informe antes de generar partidas.</p>';return}
      b.disabled=true;feedback.innerHTML='<div class="loading"><span class="spinner" aria-hidden="true"></span>Analizando el informe…</div>';
      setTimeout(()=>{if(!feedback.isConnected)return;const parsed=M.parseReport(text);b.disabled=false;
        if(parsed.errors.length||!parsed.lines.length){feedback.innerHTML='<p class="form-message" role="alert">No se pudieron interpretar las líneas '+e(parsed.errors.join(", ")||"del informe")+'. Añade cantidad, unidad y precio; no se inventará información. Tus datos se conservan.</p>';return}
        draft.lines=parsed.lines;$("#part-lines").innerHTML=partRows();updateTotals();feedback.innerHTML='<div class="note">Partidas propuestas: '+parsed.lines.length+'. Comprueba los datos antes de guardar. '+(sprint3?"Respuesta de IA simulada.":"Importación realizada desde el informe.")+'</div>';
      },700);
    }
    else if(a==="approve")confirm("Registrar aprobación","Confirma que el cliente ha aprobado este presupuesto. Se habilitará la facturación.","Registrar aprobación",()=>setQuoteStatus(id,"Aprobado"));
    else if(a==="reject")confirm("Registrar rechazo","Podrás revisar el presupuesto más adelante.","Registrar rechazo",()=>setQuoteStatus(id,"Rechazado"));
    else if(a==="reopen")confirm("Volver a borrador","Se conservarán todas las partidas. Tendrás que revisar el presupuesto antes de marcarlo pendiente.","Volver a borrador",()=>setQuoteStatus(id,"Borrador"));
    else if(a==="make-invoice")confirm("Generar factura","Se creará una factura de demostración a partir del presupuesto aprobado. No se enviará automáticamente.","Generar factura",()=>{try{const next=M.clone(db),f=M.generateInvoice(next,id);persist(next,"Factura "+f.id+" generada",()=>go("factura",f.id))}catch(err){error(err.message)}});
    else if(a==="pay")confirm("Registrar cobro","Marca la factura como cobrada. Confirma solo si el ingreso se ha recibido (simulación académica).","Confirmar cobro",()=>{try{const next=M.clone(db);M.pay(next,id);persist(next,"Cobro registrado correctamente",()=>go("factura",id))}catch(err){error(err.message)}});
    else if(a==="eligible"){go("presupuestos");$("#filter").value="Aprobado";$("#filter").dispatchEvent(new Event("change"))}
    else if(a==="print")window.print();
    else if(a==="download-report"){const q=qBy(id);if(q?.reportText){const u=URL.createObjectURL(new Blob([q.reportText],{type:"text/plain;charset=utf-8"}));const link=document.createElement("a");link.href=u;link.download=q.reportName||"informe.txt";link.click();setTimeout(()=>URL.revokeObjectURL(u),1000)}}
  });
  render();
})();
