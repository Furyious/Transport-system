import { useCallback, useEffect, useMemo, useState } from 'react';
import type { FormEvent } from 'react';
import { supabase } from './lib/supabase';
import { Activity, BadgeCheck, BusFront, CarFront, CircleDollarSign, Clock3, MapPin, RefreshCw, Route, ShieldAlert, Users, Wallet } from 'lucide-react';

type Section = 'overview'|'drivers'|'users'|'vehicles'|'routes'|'requests'|'transactions'|'settlements'|'settings';
type Row = Record<string, any>;
const sections: {id:Section;label:string;icon:any}[] = [
  {id:'overview',label:'Overview',icon:Activity},{id:'drivers',label:'Drivers',icon:BadgeCheck},
  {id:'users',label:'Users',icon:Users},{id:'vehicles',label:'Vehicles',icon:CarFront},
  {id:'routes',label:'Routes & fares',icon:Route},{id:'requests',label:'Payment requests',icon:Clock3},
  {id:'transactions',label:'Transactions',icon:CircleDollarSign},{id:'settlements',label:'Settlements',icon:Wallet},
  {id:'settings',label:'Settings',icon:ShieldAlert},
];
const money=(n:number|string)=>new Intl.NumberFormat('en-NG',{style:'currency',currency:'NGN',maximumFractionDigits:0}).format(Number(n||0));
const date=(v:string)=>v?new Date(v).toLocaleString('en-NG',{dateStyle:'medium',timeStyle:'short'}):'—';
const statusClass=(s:string)=>'admin-status '+String(s||'unknown').toLowerCase().replace(/[^a-z_]/g,'-');
export default function AdminDashboard(){
 const [section,setSection]=useState<Section>('overview');
 const [loading,setLoading]=useState(true);
 const [busy,setBusy]=useState(false);
 const [error,setError]=useState('');
 const [notice,setNotice]=useState('');
 const [data,setData]=useState<Record<string,Row[]>>({drivers:[],users:[],vehicles:[],locations:[],routes:[],fares:[],requests:[],transactions:[],settlements:[],settings:[]});
 const [locationName,setLocationName]=useState('');
 const [locationCity,setLocationCity]=useState('Malete');
 const [origin,setOrigin]=useState('');
 const [destination,setDestination]=useState('');
 const [routeLabel,setRouteLabel]=useState('');
 const [fare,setFare]=useState('');
 const [fareRoute,setFareRoute]=useState('');
 const [tarmacFare,setTarmacFare]=useState('150'); const [westendFare,setWestendFare]=useState('200');
 const [commission,setCommission]=useState('2');
 const [search,setSearch]=useState('');

 const load=useCallback(async()=>{
  setLoading(true);setError('');
  try{
   const results=await Promise.all([
    supabase.from('driver_profiles').select('user_id,display_name,phone,transport_category,verification_status,submitted_at,reviewed_at,review_note').order('submitted_at',{ascending:false}),
    supabase.from('profiles').select('user_id,full_name,phone,created_at').order('created_at',{ascending:false}),
    supabase.from('vehicles').select('id,driver_id,category,make,model,color,registration_number,is_active,created_at').order('created_at',{ascending:false}),
    supabase.from('transport_locations').select('id,name,city,location_type,is_active,created_at').order('name'),
    supabase.from('routes').select('id,label,is_active,origin_location_id,destination_location_id,origin:transport_locations!routes_origin_location_id_fkey(name),destination:transport_locations!routes_destination_location_id_fkey(name)').order('created_at',{ascending:false}),
    supabase.from('route_fares').select('id,route_id,fare_amount,currency,effective_from,effective_until,is_active').order('created_at',{ascending:false}),
    supabase.from('payment_requests').select('id,driver_id,short_code,route_label,fare_amount,currency,status,expires_at,created_at').order('created_at',{ascending:false}).limit(200),
    supabase.from('transactions').select('id,payment_request_id,passenger_id,driver_id,provider,provider_reference,fare_amount,commission_amount,processing_fee,driver_net_amount,currency,status,paid_at,created_at').order('created_at',{ascending:false}).limit(200),
    supabase.from('settlements').select('id,driver_id,provider,provider_reference,amount,currency,status,period_start,period_end,settled_at,created_at').order('created_at',{ascending:false}).limit(200),
    supabase.from('commission_settings').select('id,commission_rate,is_active,updated_at').eq('id',1).maybeSingle(),
    supabase.from('transport_category_fares').select('category,fare_amount,currency,updated_at').order('category'),
   ]);
   const labels=['drivers','users','vehicles','locations','routes','fares','requests','transactions','settlements'];
   const next:Record<string,Row[]>={};
   results.slice(0,9).forEach((r,i)=>{if(r.error)throw r.error;next[labels[i]]=(r.data||[]) as Row[]});
   if(results[9].error)throw results[9].error;
   if(results[10].error)throw results[10].error;
   const categoryRows=(results[10].data||[]) as Row[];
   const tf=categoryRows.find(x=>x.category==='tarmac'); const wf=categoryRows.find(x=>x.category==='westend');
   if(tf)setTarmacFare(String(tf.fare_amount)); if(wf)setWestendFare(String(wf.fare_amount));
   next.settings=results[9].data?[results[9].data as Row]:[];
   setData(next);
   if(results[9].data)setCommission(String(Number((results[9].data as Row).commission_rate)*100));
  }catch(e){setError(e instanceof Error?e.message:'Unable to load admin data.')}
  finally{setLoading(false)}
 },[]);
 useEffect(()=>{void load()},[load]);
 const stats=useMemo(()=>({
  users:data.users.length,drivers:data.drivers.length,pending:data.drivers.filter(x=>x.verification_status==='pending').length,
  vehicles:data.vehicles.length,requests:data.requests.length,paid:data.transactions.filter(x=>x.status==='succeeded').length,
  volume:data.transactions.filter(x=>x.status==='succeeded').reduce((sum,x)=>sum+Number(x.fare_amount||0),0),
  pendingSettlements:data.settlements.filter(x=>['pending','processing'].includes(x.status)).length
 }),[data]);
 const filtered=(rows:Row[])=>rows.filter(row=>JSON.stringify(row).toLowerCase().includes(search.toLowerCase()));
 const act=async(fn:()=>any,success:string)=>{
  setBusy(true);setError('');setNotice('');
  try{const result=await fn();if(result.error)throw result.error;setNotice(success);await load()}
  catch(e){setError(e instanceof Error?e.message:'Action failed.')}
  finally{setBusy(false)}
 };
 const reviewDriver=(id:string,status:'verified'|'rejected'|'suspended')=>act(
  ()=>supabase.from('driver_profiles').update({verification_status:status,reviewed_at:new Date().toISOString()}).eq('user_id',id),
  status==='verified'?'Driver approved.':status==='rejected'?'Driver application rejected.':'Driver suspended.'
 );
 const toggleVehicle=(row:Row)=>act(()=>supabase.from('vehicles').update({is_active:!row.is_active}).eq('id',row.id),row.is_active?'Vehicle deactivated.':'Vehicle activated.');
 const toggleRoute=(row:Row)=>act(()=>supabase.from('routes').update({is_active:!row.is_active}).eq('id',row.id),row.is_active?'Route deactivated.':'Route activated.');
 const cancelRequest=(row:Row)=>act(()=>supabase.from('payment_requests').update({status:'cancelled'}).eq('id',row.id).eq('status','open'), 'Payment request cancelled.');
 const addLocation=async(e:FormEvent)=>{e.preventDefault();await act(()=>supabase.from('transport_locations').insert({name:locationName.trim(),city:locationCity.trim(),location_type:'general'}), 'Location added.');setLocationName('')};
 const addRoute=async(e:React.FormEvent)=>{e.preventDefault();await act(()=>supabase.from('routes').insert({origin_location_id:origin,destination_location_id:destination,label:routeLabel.trim()}),'Route added.');setRouteLabel('')};
 const addFare=async(e:React.FormEvent)=>{e.preventDefault();await act(()=>supabase.from('route_fares').insert({route_id:fareRoute,fare_amount:Number(fare),currency:'NGN'}),'Fare added.');setFare('')};
 const saveCategoryFares=async(e:React.FormEvent)=>{e.preventDefault();const t=Number(tarmacFare),w=Number(westendFare);if(!Number.isFinite(t)||t<=0||!Number.isFinite(w)||w<=0){setError('Both category fares must be positive amounts.');return}await act(()=>Promise.all([supabase.from('transport_category_fares').upsert({category:'tarmac',fare_amount:t,currency:'NGN',updated_at:new Date().toISOString()},{onConflict:'category'}),supabase.from('transport_category_fares').upsert({category:'westend',fare_amount:w,currency:'NGN',updated_at:new Date().toISOString()},{onConflict:'category'})]).then(([a,b])=>({error:a.error||b.error})),'Transport category fares updated.')};
 const saveCommission=async(e:React.FormEvent)=>{e.preventDefault();const value=Number(commission);if(!Number.isFinite(value)||value<0||value>100){setError('Commission must be between 0 and 100.');return}await act(()=>supabase.from('commission_settings').upsert({id:1,commission_rate:value/100,is_active:true,updated_at:new Date().toISOString()}),'Commission setting updated.')};
 const card=(label:string,value:string|number,icon:any,detail:string)=>{const Icon=icon;return <div className="admin-stat" key={label}><span className="admin-stat-icon"><Icon size={19}/></span><div><span>{label}</span><strong>{value}</strong><small>{detail}</small></div></div>};
 const table=(headers:string[],rows:Row[],render:(r:Row)=>any)=> <div className="admin-table-wrap"><table className="admin-table"><thead><tr>{headers.map(h=><th key={h}>{h}</th>)}</tr></thead><tbody>{filtered(rows).map((r,i)=><tr key={r.id||r.user_id||i}>{render(r)}</tr>)}</tbody></table>{!rows.length&&<div className="admin-empty">No records found yet.</div>}</div>;
 const title=sections.find(s=>s.id===section)?.label||'Overview';
 return <div className="admin-shell">
  <div className="admin-heading"><div><div className="admin-kicker">MOVE CONTROL CENTRE</div><h1>Admin dashboard<span>.</span></h1><p>Manage transport operations, accounts and platform activity.</p></div><button className="admin-refresh" onClick={()=>void load()} disabled={loading}><RefreshCw size={15}/> Refresh</button></div>
  <div className="admin-layout">
   <nav className="admin-nav">{sections.map(item=><button key={item.id} className={section===item.id?'active':''} onClick={()=>{setSection(item.id);setSearch('')}}><item.icon size={17}/>{item.label}{item.id==='drivers'&&stats.pending>0&&<b>{stats.pending}</b>}</button>)}</nav>
   <section className="admin-main">
    <div className="admin-section-top"><div><h2>{title}</h2><span>Live data from Move database</span></div>{section!=='overview'&&<input className="admin-search" placeholder="Search records…" value={search} onChange={e=>setSearch(e.target.value)}/>}</div>
    {error&&<div className="admin-alert error">{error}</div>}{notice&&<div className="admin-alert success">{notice}</div>}
    {loading?<div className="admin-empty">Loading platform data…</div>:<>
    {section==='overview'&&<><div className="admin-stats">{card('Registered users',stats.users,Users,'Passenger profiles')}{card('Driver accounts',stats.drivers,BusFront,'All application statuses')}{card('Pending approvals',stats.pending,Clock3,'Require review')}{card('Active fleet',data.vehicles.filter(x=>x.is_active).length,CarFront,'Registered vehicles')}{card('Successful payments',stats.paid,CircleDollarSign,'Provider-confirmed records')}{card('Recorded volume',money(stats.volume),Wallet,'Successful transactions')}{card('Payment requests',stats.requests,Activity,'Recent requests')}{card('Pending settlements',stats.pendingSettlements,MapPin,'Awaiting provider settlement')}</div><div className="admin-callout"><ShieldAlert size={18}/><div><strong>Payments are not enabled yet</strong><p>Transactions and settlements shown here are database records. Do not mark transfers as paid manually; only verified provider events should confirm payments.</p></div></div><div className="admin-quick"><button onClick={()=>setSection('drivers')}>Review driver applications →</button><button onClick={()=>setSection('routes')}>Manage routes and fares →</button></div></>}
    {section==='drivers'&&table(['Driver','Phone','Category','Status','Submitted','Actions'],data.drivers,r=><><td><strong>{r.display_name||'Unnamed driver'}</strong><small>{r.user_id}</small></td><td>{r.phone||'—'}</td><td><strong>{r.transport_category==='tarmac'?'Tarmac shuttle':r.transport_category==='westend'?'Westend':'Not selected'}</strong></td><td><span className={statusClass(r.verification_status)}>{r.verification_status}</span></td><td>{date(r.submitted_at)}</td><td className="admin-actions">{r.verification_status!=='verified'&&<button disabled={busy} onClick={()=>void reviewDriver(r.user_id,'verified')}>Approve</button>}{r.verification_status!=='rejected'&&<button className="muted" disabled={busy} onClick={()=>void reviewDriver(r.user_id,'rejected')}>Reject</button>}{r.verification_status!=='suspended'&&r.verification_status==='verified'&&<button className="danger" disabled={busy} onClick={()=>void reviewDriver(r.user_id,'suspended')}>Suspend</button>}</td></>)}
    {section==='users'&&table(['Account','Phone','User ID','Joined'],data.users,r=><><td><strong>{r.full_name||'Move user'}</strong></td><td>{r.phone||'—'}</td><td><small>{r.user_id}</small></td><td>{date(r.created_at)}</td></>)}
    {section==='vehicles'&&table(['Vehicle','Driver ID','Registration','Status','Action'],data.vehicles,r=><><td><strong>{[r.color,r.make,r.model,r.category].filter(Boolean).join(' ')||r.category}</strong></td><td><small>{r.driver_id}</small></td><td>{r.registration_number}</td><td><span className={statusClass(r.is_active?'active':'inactive')}>{r.is_active?'Active':'Inactive'}</span></td><td><button className="admin-action-btn" disabled={busy} onClick={()=>void toggleVehicle(r)}>{r.is_active?'Deactivate':'Activate'}</button></td></>)}
    {section==='routes'&&<><div className="admin-form-grid"><form className="admin-form" onSubmit={e=>void addLocation(e)}><h3>Add transport location</h3><input required placeholder="Location name" value={locationName} onChange={e=>setLocationName(e.target.value)}/><input required placeholder="City / area" value={locationCity} onChange={e=>setLocationCity(e.target.value)}/><button disabled={busy}>Add location</button></form><form className="admin-form" onSubmit={e=>void addRoute(e)}><h3>Create route</h3><select required value={origin} onChange={e=>setOrigin(e.target.value)}><option value="">Origin</option>{data.locations.map(x=><option key={x.id} value={x.id}>{x.name} · {x.city}</option>)}</select><select required value={destination} onChange={e=>setDestination(e.target.value)}><option value="">Destination</option>{data.locations.filter(x=>x.id!==origin).map(x=><option key={x.id} value={x.id}>{x.name} · {x.city}</option>)}</select><input required placeholder="Route label" value={routeLabel} onChange={e=>setRouteLabel(e.target.value)}/><button disabled={busy||!origin||!destination}>Create route</button></form><form className="admin-form" onSubmit={e=>void addFare(e)}><h3>Add route fare</h3><select required value={fareRoute} onChange={e=>setFareRoute(e.target.value)}><option value="">Choose route</option>{data.routes.map(x=><option key={x.id} value={x.id}>{x.label}</option>)}</select><input required type="number" min="1" step="1" placeholder="Fare in ₦" value={fare} onChange={e=>setFare(e.target.value)}/><button disabled={busy||!fareRoute}>Save fare</button></form></div><form className="admin-form" onSubmit={e=>void saveCategoryFares(e)}><h3>Fixed transport category fares</h3><p>QR codes only identify the driver. These admin-set amounts determine the fare.</p><label>Tarmac shuttle fare (₦)<input required type="number" min="1" step="1" value={tarmacFare} onChange={e=>setTarmacFare(e.target.value)}/></label><label>Westend fare (₦)<input required type="number" min="1" step="1" value={westendFare} onChange={e=>setWestendFare(e.target.value)}/></label><button disabled={busy}>Save category fares</button></form><h3 className="admin-subheading">Locations ({data.locations.length})</h3>{table(['Location','City','Type','Status'],data.locations,r=><><td><strong>{r.name}</strong></td><td>{r.city}</td><td>{r.location_type}</td><td><span className={statusClass(r.is_active?'active':'inactive')}>{r.is_active?'Active':'Inactive'}</span></td></>)}<h3 className="admin-subheading">Routes ({data.routes.length})</h3>{table(['Route','Status','Action'],data.routes,r=><><td><strong>{r.label}</strong><small>{r.origin?.name||'—'} → {r.destination?.name||'—'}</small></td><td><span className={statusClass(r.is_active?'active':'inactive')}>{r.is_active?'Active':'Inactive'}</span></td><td><button className="admin-action-btn" disabled={busy} onClick={()=>void toggleRoute(r)}>{r.is_active?'Deactivate':'Activate'}</button></td></>)}<h3 className="admin-subheading">Configured fares ({data.fares.length})</h3>{table(['Route ID','Fare','Effective from','Status'],data.fares,r=><><td><small>{r.route_id}</small></td><td><strong>{money(r.fare_amount)}</strong></td><td>{date(r.effective_from)}</td><td><span className={statusClass(r.is_active?'active':'inactive')}>{r.is_active?'Active':'Inactive'}</span></td></>)}</>}
    {section==='requests'&&table(['Code','Driver','Journey','Fare','Status','Created','Action'],data.requests,r=><><td><strong>{r.short_code}</strong></td><td><small>{r.driver_id}</small></td><td>{r.route_label}</td><td>{money(r.fare_amount)}</td><td><span className={statusClass(r.status)}>{r.status}</span></td><td>{date(r.created_at)}</td><td>{r.status==='open'&&<button className="admin-action-btn danger" disabled={busy} onClick={()=>void cancelRequest(r)}>Cancel</button>}</td></>)}
    {section==='transactions'&&table(['Reference','Passenger','Driver','Fare','Commission','Driver net','Status','Paid at'],data.transactions,r=><><td><strong>{r.provider_reference||'Pending reference'}</strong><small>{r.provider||'—'}</small></td><td><small>{r.passenger_id}</small></td><td><small>{r.driver_id}</small></td><td>{money(r.fare_amount)}</td><td>{money(r.commission_amount)}</td><td>{money(r.driver_net_amount)}</td><td><span className={statusClass(r.status)}>{r.status}</span></td><td>{date(r.paid_at)}</td></>)}
    {section==='settlements'&&table(['Driver','Provider','Reference','Amount','Status','Period','Settled'],data.settlements,r=><><td><small>{r.driver_id}</small></td><td>{r.provider}</td><td>{r.provider_reference||'—'}</td><td><strong>{money(r.amount)}</strong></td><td><span className={statusClass(r.status)}>{r.status}</span></td><td>{date(r.period_start)} – {date(r.period_end)}</td><td>{date(r.settled_at)}</td></>)}
    {section==='settings'&&<><form className="admin-form admin-settings-form" onSubmit={e=>void saveCommission(e)}><h3>Platform commission</h3><p>Current configured commission is deducted from driver earnings when payment processing is implemented.</p><label>Commission percentage<input required type="number" min="0" max="100" step="0.1" value={commission} onChange={e=>setCommission(e.target.value)}/></label><button disabled={busy}>Save commission setting</button></form><div className="admin-callout"><ShieldAlert size={18}/><div><strong>Admin access is protected</strong><p>Only accounts in the private admin allowlist can access protected data. Never add admin access from a public signup form.</p></div></div></>}
    </>}
   </section>
  </div>
 </div>;
}
