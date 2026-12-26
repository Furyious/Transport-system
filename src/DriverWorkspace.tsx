import { useRef, useState } from 'react';
import type { FormEvent } from 'react';
import { Activity, ArrowRight, BadgeCheck, BusFront, CarFront, Copy, Download, QrCode, ShieldCheck, Wallet, Clock3 } from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';

type Vehicle={id:string;category:string;make:string|null;model:string|null;color:string|null;registration_number:string};
type Tx={id:string;passenger_id:string;fare_amount:number;status:string;paid_at:string|null;created_at:string;passenger_name?:string};
type Props={
 user:any;status:string|null;driverName:string;setDriverName:(v:string)=>void;driverPhone:string;setDriverPhone:(v:string)=>void;driverLicenceNumber:string;setDriverLicenceNumber:(v:string)=>void;
 driverCategory:'tarmac'|'westend';setDriverCategory:(v:'tarmac'|'westend')=>void;driverBusy:boolean;
 submitApplication:(e:FormEvent)=>void;vehicles:Vehicle[];driverCode:string;transactions:Tx[];earnings:number;walletBalance:number;
 notify:(s:string)=>void;setRole:(v:'passenger'|'driver')=>void;setAuthOpen:(v:boolean)=>void;
};
const money=(n:number)=>new Intl.NumberFormat('en-NG',{style:'currency',currency:'NGN',maximumFractionDigits:0}).format(n||0);
export default function DriverWorkspace(p:Props){
 const [page,setPage]=useState<'home'|'code'|'vehicles'|'activity'>('home');
 const qrSvgRef=useRef<SVGSVGElement|null>(null);
 const qrCardRef=useRef<HTMLElement|null>(null);
 const downloadQr=async()=>{
  const card=qrCardRef.current;
  if(!card||!p.driverCode){p.notify('Your driver QR card is not ready yet.');return;}
  try{
   await document.fonts?.ready;
   const rect=card.getBoundingClientRect();
   const width=Math.ceil(rect.width);
   const height=Math.ceil(rect.height);
   const clone=card.cloneNode(true) as HTMLElement;
   const copyStyles=(source:Element,target:Element,pseudo?:'::before'|'::after')=>{
    const computed=getComputedStyle(source,pseudo);
    for(let i=0;i<computed.length;i++){
     const key=computed[i];
     if(key==='content')continue;
     target instanceof HTMLElement
      ? target.style.setProperty(key,computed.getPropertyValue(key),computed.getPropertyPriority(key))
      : target.setAttribute('style',(target.getAttribute('style')||'')+key+':'+computed.getPropertyValue(key)+';');
    }
   };
   const sourceNodes=[card,...Array.from(card.querySelectorAll('*'))];
   const cloneNodes=[clone,...Array.from(clone.querySelectorAll('*'))];
   sourceNodes.forEach((source,index)=>{const target=cloneNodes[index];if(target)copyStyles(source,target);});
   clone.style.setProperty('width',width+'px');
   clone.style.setProperty('max-width','none');
   clone.style.setProperty('margin','0');
   clone.style.setProperty('box-sizing','border-box');
   (['::before','::after'] as const).forEach(pseudo=>{
    const styles=getComputedStyle(card,pseudo);
    if(styles.content==='none'||styles.content==='normal')return;
    const decoration=document.createElement('span');
    decoration.setAttribute('aria-hidden','true');
    copyStyles(card,decoration,pseudo);
    decoration.style.setProperty('content','');
    if(pseudo==='::before')clone.insertBefore(decoration,clone.firstChild);
    else clone.appendChild(decoration);
   });
   const XHTML='http://www.w3.org/1999/xhtml';
   const wrapper=document.createElementNS(XHTML,'div');
   wrapper.setAttribute('xmlns',XHTML);
   wrapper.setAttribute('style',`width:${width}px;height:${height}px;overflow:hidden;background:#12372b;`);
   wrapper.appendChild(clone);
   const markup=new XMLSerializer().serializeToString(wrapper);
   const svg=`<svg xmlns="http://www.w3.org/2000/svg" width="${width*3}" height="${height*3}" viewBox="0 0 ${width} ${height}"><foreignObject x="0" y="0" width="${width}" height="${height}">${markup}</foreignObject></svg>`;
   const svgBlob=new Blob([svg],{type:'image/svg+xml;charset=utf-8'});
   const imageUrl=URL.createObjectURL(svgBlob);
   const image=new Image();
   await new Promise<void>((resolve,reject)=>{image.onload=()=>resolve();image.onerror=()=>reject(new Error('Could not render the QR card'));image.src=imageUrl;});
   const canvas=document.createElement('canvas');
   canvas.width=width*3;canvas.height=height*3;
   const context=canvas.getContext('2d');
   if(!context)throw new Error('Image export is unavailable');
   context.scale(3,3);
   context.drawImage(image,0,0,width,height);
   URL.revokeObjectURL(imageUrl);
   const png=await new Promise<Blob>((resolve,reject)=>canvas.toBlob(blob=>blob?resolve(blob):reject(new Error('Could not create PNG')),'image/png'));
   const downloadUrl=URL.createObjectURL(png);
   const link=document.createElement('a');
   link.href=downloadUrl;
   link.download='move-driver-qr-card-'+p.driverCode+'.png';
   document.body.appendChild(link);link.click();link.remove();
   window.setTimeout(()=>URL.revokeObjectURL(downloadUrl),1500);
   p.notify('Your website QR card was downloaded as a high-resolution PNG.');
  }catch(error){
   console.error('Move QR card export failed:',error);
   p.notify('Could not export the QR card. Please try again.');
  }
 };
 const pending=p.status!=='verified';
 const qrValue=window.location.origin+import.meta.env.BASE_URL+'?driver='+encodeURIComponent(p.driverCode);
 const nav=[{id:'home' as const,label:'Dashboard',icon:Activity},{id:'code' as const,label:'My driver QR',icon:QrCode},{id:'vehicles' as const,label:'My vehicles',icon:CarFront},{id:'activity' as const,label:'Transactions',icon:Clock3}];
 if(!p.user)return <div className="driver-onboarding"><div className="driver-onboarding-icon"><BusFront size={28}/></div><span className="eyebrow">DRIVER WORKSPACE</span><h1>Move your transport business forward<span>.</span></h1><p>Sign in to apply for driver access or manage your approved driver account.</p><button className="primary-btn" onClick={()=>p.setAuthOpen(true)}>Sign in to continue <ArrowRight size={17}/></button></div>;
 if(!p.status)return <div className="driver-onboarding"><div className="driver-onboarding-icon"><BusFront size={28}/></div><span className="eyebrow">DRIVER REGISTRATION</span><h1>Become a Move driver<span>.</span></h1><p>Submit your details for review. Driver tools become available after approval.</p><form className="driver-application" onSubmit={p.submitApplication}><label>Display name<input required value={p.driverName} onChange={e=>p.setDriverName(e.target.value)} placeholder="Name passengers will see"/></label><label>Phone number<input required type="tel" value={p.driverPhone} onChange={e=>p.setDriverPhone(e.target.value)} placeholder="Your contact number"/></label><label>Driving licence number<input required value={p.driverLicenceNumber} onChange={e=>p.setDriverLicenceNumber(e.target.value.toUpperCase())} placeholder="Enter your valid driving licence number" autoComplete="off"/><small>Required for driver verification. Your application cannot be submitted without it.</small></label><label>Transport category<select required value={p.driverCategory} onChange={e=>p.setDriverCategory(e.target.value as 'tarmac'|'westend')}><option value="tarmac">Tarmac shuttle</option><option value="westend">Westend</option></select><small>An administrator verifies your category before approval. It determines the fare.</small></label><button className="primary-btn" disabled={p.driverBusy}>{p.driverBusy?'Submitting…':'Submit driver application'} <ArrowRight size={17}/></button></form></div>;
 if(pending)return <div className="driver-onboarding"><div className="driver-onboarding-icon"><Clock3 size={28}/></div><span className="eyebrow">DRIVER APPLICATION</span><h1>{p.status==='rejected'?'Application needs attention':p.status==='suspended'?'Driver access suspended':'We’re reviewing your application'}<span>.</span></h1><p>{p.status==='pending'?'Your application is waiting for administrator approval. Your driver tools will appear here once approved.':p.status==='rejected'?'Your application was not approved. Please contact support for the review note.':'Your driver access is currently suspended. Contact support if you believe this is a mistake.'}</p><div className="driver-review-state"><span className={'admin-status '+p.status}>{p.status}</span><small>Application status</small></div></div>;
 return <div className="driver-workspace">
  <div className="driver-workspace-head"><div><span className="eyebrow">MOVE DRIVER CENTRE</span><h1>Driver dashboard<span>.</span></h1><p>Your driver account, QR identity, wallet overview and ride payments.</p></div><span className="verified-pill"><BadgeCheck size={15}/> Verified driver</span></div>
  <div className="driver-workspace-layout">
   <nav className="driver-workspace-nav">{nav.map(item=><button key={item.id} className={page===item.id?'active':''} onClick={()=>setPage(item.id)}><item.icon size={17}/>{item.label}</button>)}<div className="driver-nav-note"><ShieldCheck size={16}/><span>Your driver account is verified.</span></div></nav>
   <section className="driver-workspace-main">
    {page==='home'&&<><div className="driver-greeting"><div><span className="eyebrow">WELCOME BACK</span><h2>{p.user.user_metadata?.full_name||p.user.email}</h2><p>Your reusable driver code is ready to show passengers.</p></div><button className="primary-btn" onClick={()=>setPage('code')}><QrCode size={17}/> Show my QR code</button></div>
     <div className="driver-metric-grid"><div className="driver-metric"><span><Wallet size={18}/></span><small>Wallet balance</small><strong>{money(p.walletBalance)}</strong><em>Same account balance as Passenger mode · preview</em></div><div className="driver-metric"><span><Activity size={18}/></span><small>Payments received</small><strong>{p.transactions.filter(t=>t.status==='succeeded').length}</strong><em>Total received: {money(p.earnings)}</em></div><div className="driver-metric"><span><CarFront size={18}/></span><small>Registered vehicles</small><strong>{p.vehicles.length}</strong><em>On your account</em></div></div>
     <div className="driver-panel"><div className="driver-panel-head"><div><h3>Your driver identity</h3><p>This code stays the same. Passengers scan it to identify your account.</p></div></div><div className="driver-list-row"><div><strong>Driver code</strong><small>Reusable · not tied to a single journey</small></div><b>{p.driverCode||'Preparing code…'}</b></div><button className="text-link" onClick={()=>setPage('code')}>View QR code <ArrowRight size={15}/></button></div>
     <div className="driver-panel"><div className="driver-panel-head"><div><h3>Recent payments received</h3><p>See the passenger account and amount for each confirmed payment.</p></div><button className="text-link" onClick={()=>setPage('activity')}>View history <ArrowRight size={14}/></button></div>{p.transactions.length?p.transactions.slice(0,5).map(t=><div className="driver-list-row" key={t.id}><div><strong>{t.passenger_name||'Move passenger'}</strong><small>{new Date(t.paid_at||t.created_at).toLocaleString('en-NG')}</small></div><b>{money(Number(t.fare_amount))}</b></div>):<div className="driver-empty">No confirmed ride payments yet.</div>}</div>
    </>}
    {page==='code'&&<><div className="driver-page-title"><span className="eyebrow">YOUR PERMANENT DRIVER ID</span><h2>My driver QR code</h2><p>Display this same QR code to passengers. It identifies you; the admin-approved category determines the fare.</p></div><section className="move-qr-ticket" ref={qrCardRef}><div className="move-qr-top"><div className="move-qr-brand"><span className="move-qr-mark">m</span><span>move<span>.</span></span></div><span className="move-qr-live"><i/> DRIVER ID</span></div><div className="move-qr-heading"><span className="eyebrow">SCAN TO IDENTIFY DRIVER</span><h2>Move ride payment<span>.</span></h2><p>This QR code does not contain a fare or expire after a ride.</p></div><div className="move-qr-code-wrap"><div className="move-qr-code"><QRCodeSVG ref={qrSvgRef} value={qrValue} size={210} level="H" includeMargin/></div><span className="move-qr-scan-label">OPEN MOVE · SCAN QR CODE</span></div><div className="move-qr-manual"><span>DRIVER CODE</span><strong>{p.driverCode||'Loading…'}</strong><small>Passengers can enter this code manually.</small></div><div className="move-qr-actions"><button className="move-qr-copy" onClick={downloadQr} disabled={!p.driverCode}><Download size={15}/> Download print-ready QR</button><button className="move-qr-copy" onClick={()=>{navigator.clipboard?.writeText(p.driverCode);p.notify('Driver code copied.')}}><Copy size={15}/> Copy driver code</button></div></section></>}
    {page==='vehicles'&&<><div className="driver-page-title"><span className="eyebrow">YOUR FLEET</span><h2>My vehicles</h2><p>Vehicles currently registered to your driver account.</p></div>{p.vehicles.length?p.vehicles.map(v=><div className="driver-vehicle-card" key={v.id}><span><CarFront size={21}/></span><div><strong>{[v.color,v.make,v.model].filter(Boolean).join(' ')||v.category}</strong><small>{v.category} · {v.registration_number||'No registration provided'}</small></div><BadgeCheck size={17}/></div>):<div className="driver-empty">No vehicles have been added to your account yet.</div>}</>}
    {page==='activity'&&<><div className="driver-page-title"><span className="eyebrow">YOUR RECORDS</span><h2>Transactions</h2><p>Payments received, including the passenger account and amount.</p></div>{p.transactions.length?p.transactions.map(t=><div className="driver-list-row" key={t.id}><div><strong>{t.passenger_name||'Move passenger'}</strong><small>{new Date(t.paid_at||t.created_at).toLocaleString('en-NG')} · {t.status}</small></div><b>{money(Number(t.fare_amount))}</b></div>):<div className="driver-empty">Your confirmed ride payments will appear here.</div>}</>}
   </section>
  </div>
  <div className="driver-passenger-switch"><div><strong>Need to pay for your own ride?</strong><span>Switch to Passenger mode without signing out.</span></div><button onClick={()=>p.setRole('passenger')}>Switch to Passenger <ArrowRight size={16}/></button></div>
 </div>;
}