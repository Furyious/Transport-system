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
 const downloadQr=()=>{
  const qr=qrSvgRef.current;
  if(!qr||!p.driverCode){p.notify('Your driver QR code is not ready yet.');return;}
  const esc=(value:string)=>value.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&apos;');
  const qrMarkup=qr.innerHTML;
  const driver=esc(p.driverName||p.user.user_metadata?.full_name||'Move Driver');
  const code=esc(p.driverCode);
  const ticket=`<svg xmlns="http://www.w3.org/2000/svg" width="1000" height="1400" viewBox="0 0 1000 1400">
   <rect width="1000" height="1400" fill="#f3f6f4"/>
   <rect x="45" y="45" width="910" height="1310" rx="42" fill="#ffffff"/>
   <path d="M87 45h826a42 42 0 0 1 42 42v270H45V87a42 42 0 0 1 42-42z" fill="#102b25"/>
   <text x="105" y="145" fill="#ffffff" font-family="Arial,sans-serif" font-size="62" font-weight="700">move.</text>
   <text x="895" y="135" text-anchor="end" fill="#c9e5d9" font-family="Arial,sans-serif" font-size="25" font-weight="700" letter-spacing="4">DRIVER ID</text>
   <text x="105" y="235" fill="#ffffff" font-family="Arial,sans-serif" font-size="37" font-weight="700">SCAN TO IDENTIFY DRIVER</text>
   <text x="105" y="285" fill="#d8e9e1" font-family="Arial,sans-serif" font-size="25">One permanent QR code for your Move driver account.</text>
   <text x="500" y="405" text-anchor="middle" fill="#102b25" font-family="Arial,sans-serif" font-size="42" font-weight="700">${driver}</text>
   <text x="500" y="455" text-anchor="middle" fill="#60746c" font-family="Arial,sans-serif" font-size="23">Show this code to passengers before each ride</text>
   <rect x="235" y="500" width="530" height="530" rx="26" fill="#ffffff" stroke="#dce7e1" stroke-width="4"/>
   <svg x="275" y="540" width="450" height="450" viewBox="0 0 210 210" shape-rendering="crispEdges">${qrMarkup}</svg>
   <text x="500" y="1095" text-anchor="middle" fill="#60746c" font-family="Arial,sans-serif" font-size="22" font-weight="700" letter-spacing="3">YOUR PERMANENT DRIVER CODE</text>
   <text x="500" y="1165" text-anchor="middle" fill="#102b25" font-family="Arial,sans-serif" font-size="62" font-weight="700" letter-spacing="7">${code}</text>
   <path d="M105 1210h790" stroke="#dce7e1" stroke-width="3"/>
   <text x="500" y="1265" text-anchor="middle" fill="#102b25" font-family="Arial,sans-serif" font-size="23" font-weight="700">The QR identifies you. It does not contain a fare.</text>
   <text x="500" y="1310" text-anchor="middle" fill="#60746c" font-family="Arial,sans-serif" font-size="20">Passengers scan to view your verified driver details and fare.</text>
  </svg>`;
  const blob=new Blob([ticket],{type:'image/svg+xml;charset=utf-8'});
  const url=URL.createObjectURL(blob);const link=document.createElement('a');link.href=url;link.download='move-driver-qr-card-'+p.driverCode+'.svg';document.body.appendChild(link);link.click();link.remove();window.setTimeout(()=>URL.revokeObjectURL(url),1000);
  p.notify('Complete Move driver QR card downloaded for printing.');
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
    {page==='code'&&<><div className="driver-page-title"><span className="eyebrow">YOUR PERMANENT DRIVER ID</span><h2>My driver QR code</h2><p>Display this same QR code to passengers. It identifies you; the admin-approved category determines the fare.</p></div><section className="move-qr-ticket"><div className="move-qr-top"><div className="move-qr-brand"><span className="move-qr-mark">m</span><span>move<span>.</span></span></div><span className="move-qr-live"><i/> DRIVER ID</span></div><div className="move-qr-heading"><span className="eyebrow">SCAN TO IDENTIFY DRIVER</span><h2>Move ride payment<span>.</span></h2><p>This QR code does not contain a fare or expire after a ride.</p></div><div className="move-qr-code-wrap"><div className="move-qr-code"><QRCodeSVG ref={qrSvgRef} value={qrValue} size={210} level="H" includeMargin/></div><span className="move-qr-scan-label">OPEN MOVE · SCAN QR CODE</span></div><div className="move-qr-manual"><span>DRIVER CODE</span><strong>{p.driverCode||'Loading…'}</strong><small>Passengers can enter this code manually.</small></div><div className="move-qr-actions"><button className="move-qr-copy" onClick={downloadQr} disabled={!p.driverCode}><Download size={15}/> Download print-ready QR</button><button className="move-qr-copy" onClick={()=>{navigator.clipboard?.writeText(p.driverCode);p.notify('Driver code copied.')}}><Copy size={15}/> Copy driver code</button></div></section></>}
    {page==='vehicles'&&<><div className="driver-page-title"><span className="eyebrow">YOUR FLEET</span><h2>My vehicles</h2><p>Vehicles currently registered to your driver account.</p></div>{p.vehicles.length?p.vehicles.map(v=><div className="driver-vehicle-card" key={v.id}><span><CarFront size={21}/></span><div><strong>{[v.color,v.make,v.model].filter(Boolean).join(' ')||v.category}</strong><small>{v.category} · {v.registration_number||'No registration provided'}</small></div><BadgeCheck size={17}/></div>):<div className="driver-empty">No vehicles have been added to your account yet.</div>}</>}
    {page==='activity'&&<><div className="driver-page-title"><span className="eyebrow">YOUR RECORDS</span><h2>Transactions</h2><p>Payments received, including the passenger account and amount.</p></div>{p.transactions.length?p.transactions.map(t=><div className="driver-list-row" key={t.id}><div><strong>{t.passenger_name||'Move passenger'}</strong><small>{new Date(t.paid_at||t.created_at).toLocaleString('en-NG')} · {t.status}</small></div><b>{money(Number(t.fare_amount))}</b></div>):<div className="driver-empty">Your confirmed ride payments will appear here.</div>}</>}
   </section>
  </div>
  <div className="driver-passenger-switch"><div><strong>Need to pay for your own ride?</strong><span>Switch to Passenger mode without signing out.</span></div><button onClick={()=>p.setRole('passenger')}>Switch to Passenger <ArrowRight size={16}/></button></div>
 </div>;
}