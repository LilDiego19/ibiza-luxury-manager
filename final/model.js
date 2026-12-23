(function(root){
  "use strict";
  const round=n=>Math.round((Number(n)+Number.EPSILON)*100)/100;
  const total=(lines=[],vat=21)=>{const base=round(lines.reduce((s,l)=>s+round(Number(l.qty)*Number(l.price)),0));const tax=round(base*Number(vat)/100);return {base,tax,total:round(base+tax)}};
  const id=(prefix,items)=>prefix+'-'+String(Math.max(0,...items.map(x=>Number(x.id.split('-').pop())||0))+1).padStart(5,'0');
  const clone=x=>JSON.parse(JSON.stringify(x));
  const now=()=>new Date().toISOString().slice(0,10);
  const report="Preparación y reparación de paredes; 40; m²; 18\nPintura interior y acabados; 40; m²; 24\nColocación de revestimiento; 12; m²; 55";
  const seed=()=>({clients:[
    {id:"CLI-00001",name:"María Torres",type:"Particular",contact:"maria@example.test",location:"Santa Eulària",note:"Cliente ficticio"},
    {id:"CLI-00002",name:"Villas del Mediterráneo S.L.",type:"Empresa",contact:"villas@example.test",location:"Sant Josep",note:"Empresa ficticia"},
    {id:"CLI-00003",name:"Carlos Ferrer",type:"Particular",contact:"carlos@example.test",location:"Ibiza",note:"Cliente ficticio"}
  ],projects:[
    {id:"PR-00001",client:"CLI-00001",name:"Reforma villa Es Cubells",location:"Es Cubells",status:"En ejecución",note:"Reforma interior"},
    {id:"PR-00002",client:"CLI-00002",name:"Reforma integral apartamento",location:"Sant Josep",status:"Presupuesto pendiente",note:"Obra blanca y acabados"},
    {id:"PR-00003",client:"CLI-00003",name:"Renovación de cocina",location:"Ibiza",status:"Finalizado",note:"Acabados interiores"}
  ],quotes:[
    {id:"PRE-00010",project:"PR-00003",title:"Renovación de cocina",date:"2026-12-02",validity:"30 días",vat:21,lines:[{description:"Acabados",qty:1,unit:"ud",price:2000}],status:"Aprobado",reportName:"",reportText:""},
    {id:"PRE-00011",project:"PR-00001",title:"Reforma villa Es Cubells",date:"2026-12-10",validity:"30 días",vat:21,lines:[{description:"Obra blanca",qty:1,unit:"ud",price:4000}],status:"Aprobado",reportName:"Informe de obra Es Cubells.txt",reportText:report},
    {id:"PRE-00012",project:"PR-00002",title:"Reforma apartamento",date:"2026-12-17",validity:"30 días",vat:21,lines:[{description:"Preparación de superficies",qty:40,unit:"m²",price:30},{description:"Pintura y revestimientos",qty:50,unit:"m²",price:45}],status:"Pendiente de aprobación",reportName:"",reportText:""}
  ],invoices:[
    {id:"FAC-00001",quote:"PRE-00010",date:"2026-12-04",status:"Cobrada",paidDate:"2026-12-12"},
    {id:"FAC-00003",quote:"PRE-00011",date:"2026-12-18",status:"Pendiente de cobro",paidDate:""}
  ]});
  function parseReport(text){
    const lines=[];const errors=[];
    String(text).trim().split(/\r?\n/).filter(s=>s.trim()).forEach((line,i)=>{
      const p=line.split(';').map(s=>s.trim());const qty=Number((p[1]||'').replace(',','.')),price=Number((p[3]||'').replace(',','.'));
      if(p.length!==4||!p[0]||!p[1]||!p[2]||!p[3]||!Number.isFinite(qty)||qty<=0||!Number.isFinite(price)||price<0)errors.push(i+1);
      else lines.push({description:p[0],qty,unit:p[2],price});
    });return {lines,errors};
  }
  function validateQuote(q,db){
    if(!db.projects.some(p=>p.id===q.project))return "Selecciona un proyecto válido.";
    if(!q.title.trim()||!q.date||!q.validity.trim())return "Completa el título, la fecha y la validez.";
    if(!Number.isFinite(q.vat)||q.vat<0||q.vat>100)return "Revisa el porcentaje de IVA.";
    if(!q.lines.length||q.lines.some(l=>!l.description.trim()||!l.unit.trim()||!Number.isFinite(l.qty)||l.qty<=0||!Number.isFinite(l.price)||l.price<0))return "Revisa todas las partidas: concepto, cantidad positiva, unidad y precio válido.";
    return "";
  }
  function generateInvoice(db,quoteId,date=now()){
    const q=db.quotes.find(x=>x.id===quoteId);
    if(!q||q.status!=="Aprobado")throw Error("Solo se factura un presupuesto aprobado.");
    if(db.invoices.some(x=>x.quote===quoteId))throw Error("Ya existe una factura para este presupuesto.");
    const inv={id:id("FAC",db.invoices),quote:quoteId,date,status:"Pendiente de cobro",paidDate:""};db.invoices.push(inv);return inv;
  }
  function pay(db,invoiceId,date=now()){
    const f=db.invoices.find(x=>x.id===invoiceId);
    if(!f||f.status!=="Pendiente de cobro")throw Error("La factura no está pendiente de cobro.");
    f.status="Cobrada";f.paidDate=date;return f;
  }
  function archive(db){
    const p=id=>db.projects.find(x=>x.id===id), c=id=>db.clients.find(x=>x.id===id);
    const info=q=>{const project=p(q.project);return {project:project?.name||"—",client:c(project?.client)?.name||"—"}};
    return [...db.quotes.flatMap(q=>[{id:q.id,type:"Presupuesto",date:q.date,status:q.status,...info(q),target:q.id},...(q.reportText?[{id:"INF-"+q.id.slice(-5),type:"Informe",date:q.date,status:"Archivado",...info(q),target:q.id,name:q.reportName}]:[])]),...db.invoices.map(f=>{const q=db.quotes.find(q=>q.id===f.quote);return {id:f.id,type:"Factura",date:f.date,status:f.status,...info(q),target:f.id}})].sort((a,b)=>b.date.localeCompare(a.date));
  }
  function load(storage,key){const raw=storage.getItem(key);if(!raw)return seed();const d=JSON.parse(raw);if(!Array.isArray(d.clients)||!Array.isArray(d.projects)||!Array.isArray(d.quotes)||!Array.isArray(d.invoices))throw Error("Formato de datos no válido.");return d}
  function save(storage,key,value){const json=JSON.stringify(value);storage.setItem(key,json);if(storage.getItem(key)!==json)throw Error("No se pudo verificar el guardado.");return true}
  const model={round,total,id,clone,now,report,seed,parseReport,validateQuote,generateInvoice,pay,archive,load,save};
  if(typeof module!=="undefined"&&module.exports)module.exports=model;else root.ILM=model;
})(typeof window!=="undefined"?window:this);
