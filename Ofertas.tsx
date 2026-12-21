import {FormEvent,useEffect,useState} from 'react';
import {Product,Promo,esMisterio,money,promoVigente,sb} from './lib';

const inp='w-full border border-neutral-300 px-3 py-3 text-base outline-none focus:border-black';
const btn='bg-black px-4 py-3 text-sm text-white disabled:opacity-50';
const toLocal=(iso:string)=>{const d=new Date(iso);d.setMinutes(d.getMinutes()-d.getTimezoneOffset());return d.toISOString().slice(0,16)};

async function shrink(file:File):Promise<Blob>{const b=await createImageBitmap(file),k=Math.min(1,1600/Math.max(b.width,b.height));const c=document.createElement('canvas');c.width=Math.round(b.width*k);c.height=Math.round(b.height*k);c.getContext('2d')!.drawImage(b,0,0,c.width,c.height);return new Promise(r=>c.toBlob(x=>r(x!),'image/jpeg',.85))}

export function PromoImgs({imgs}:{imgs?:string[]}){return imgs&&imgs.length?<div className={`mb-6 grid gap-3 ${imgs.length>1?'sm:grid-cols-2':''}`}>{imgs.map(u=><img key={u} src={u} alt="" className="w-full"/>)}</div>:null}

export function Timer({to,label='Termina en'}:{to:string;label?:string}){
  const[now,setNow]=useState(Date.now());
  useEffect(()=>{const t=setInterval(()=>setNow(Date.now()),1000);return()=>clearInterval(t)},[]);
  const ms=new Date(to).getTime()-now;
  useEffect(()=>{if(ms<=0)location.reload()},[ms<=0]);
  if(ms<=0)return null;
  const box=(n:number,l:string)=><div className="w-14 bg-black py-1 text-center text-white"><div className="text-xl font-semibold">{String(n).padStart(2,'0')}</div><div className="text-[10px]">{l}</div></div>;
  return <div className="flex items-center gap-2"><span className="text-sm text-neutral-600">{label}</span>{box(Math.floor(ms/864e5),'días')}{box(Math.floor(ms/36e5)%24,'horas')}{box(Math.floor(ms/6e4)%60,'min')}{box(Math.floor(ms/1e3)%60,'seg')}</div>;
}

export function AdminOfertas({tipo,items,promos,flash,reload}:{tipo:'oferta'|'descuento';items:Product[];promos:Promo[];flash:(t:string)=>void;reload:()=>void}){
  const[e,setE]=useState<Partial<Promo>|null>(null);
  const lista=promos.filter(x=>(x.tipo??'oferta')===tipo);
  const del=async(x:Promo)=>{if(!confirm(`¿Eliminar la oferta ${x.name}?`))return;const{error}=await sb.from('promos').delete().eq('id',x.id);if(error)return flash('Error: '+error.message);flash('Eliminada ✓');reload()};
  if(e)return <PromoForm key={e.id??'nueva'} p={e} items={items} flash={flash} done={()=>{setE(null);reload()}} cancel={()=>setE(null)}/>;
  return <>
    <button className={btn+' mb-4'} onClick={()=>setE({tipo})}>Crear {tipo}</button>
    {!lista.length&&<p className="py-10 text-center text-neutral-500">Todavía no creaste nada acá.</p>}
    <ul className="divide-y divide-neutral-200">{lista.map(x=><li key={x.id} className="flex flex-wrap items-center gap-3 py-3">
      <div className="min-w-0 flex-1"><p className="font-medium">{x.name}</p>
        <p className="text-sm text-neutral-500">{x.precio?money(x.precio)+' · ':''}{esMisterio(x)?'Mystery Box · '+(x.grupos??[]).map(g=>g.cantidad+' '+g.nombre).join(' + '):x.product_ids.length+' perfumes'} · {x.starts_at&&`empieza ${new Date(x.starts_at).toLocaleString('es-AR')} · `}{x.ends_at?`termina ${new Date(x.ends_at).toLocaleString('es-AR')}`:'sin fecha de fin'} · {promoVigente(x)?'Activa':(x.active&&x.starts_at&&new Date(x.starts_at).getTime()>Date.now()?'Programada':'Inactiva')}</p></div>
      <div className="flex gap-2 text-sm"><button className="border border-neutral-300 px-3 py-2" onClick={()=>setE(x)}>Editar</button><button className="border border-red-300 px-3 py-2 text-red-700" onClick={()=>del(x)}>Eliminar</button></div>
    </li>)}</ul>
  </>;
}

function PromoForm({p,items,flash,done,cancel}:{p:Partial<Promo>;items:Product[];flash:(t:string)=>void;done:()=>void;cancel:()=>void}){
  const[f,setF]=useState({name:p.name??'',precio:String(p.precio??Object.values(p.prices??{})[0]??''),ends:p.ends_at?toLocal(p.ends_at):'',starts:p.starts_at?toLocal(p.starts_at):'',grupos:(p.grupos&&p.grupos.length?p.grupos:[{nombre:'Perfumes',cantidad:Number(p.cantidad)||0,ids:p.product_ids??[]}]).map(g=>({nombre:g.nombre,cant:String(g.cantidad||''),ids:g.ids})),active:p.active??true,images:p.images??[],ids:p.product_ids??[],azar:esMisterio(p as Promo),fr:String((p.grupos??[]).find(g=>g.nombre==='Frascos')?.cantidad??''),tu:String((p.grupos??[]).find(g=>g.nombre==='Tubitos')?.cantidad??'')});
  const[busy,setBusy]=useState(false);
  const subir=async(files:FileList|null)=>{if(!files)return;setBusy(true);try{const urls:string[]=[];for(const file of Array.from(files)){const path=`${crypto.randomUUID()}.jpg`;const{error}=await sb.storage.from('perfumes').upload(path,await shrink(file),{contentType:'image/jpeg'});if(error)throw error;urls.push(sb.storage.from('perfumes').getPublicUrl(path).data.publicUrl)}setF(x=>({...x,images:[...x.images,...urls]}))}catch(e){flash('Error al subir la foto: '+(e as Error).message)}setBusy(false)};
  const setG=(i:number,c:Partial<{nombre:string;cant:string;ids:string[]}>)=>setF(x=>({...x,grupos:x.grupos.map((g,k)=>k===i?{...g,...c}:g)}));
  const toggle=(id:string)=>setF(x=>({...x,ids:x.ids.includes(id)?x.ids.filter(i=>i!==id):[...x.ids,id]}));
  const save=async(ev:FormEvent)=>{
    ev.preventDefault();
    const pr=Number(f.precio);
    if(!(pr>0))return flash('Poné cuánto sale');
    const esO=(p.tipo??'oferta')==='oferta';
    const mis=esO&&f.azar,nf=Number(f.fr||0),nt=Number(f.tu||0);
    if(mis&&!(Number.isInteger(nf)&&Number.isInteger(nt)&&nf>=0&&nt>=0&&nf+nt>0))return flash('Poné cuántos frascos y cuántos tubitos lleva (al menos 1 en total)');
    const ids=mis?[]:esO?[...new Set(f.grupos.flatMap(g=>g.ids))]:f.ids;
    if(!mis&&!ids.length)return flash('Elegí al menos un perfume');
    if(esO&&!mis){const mal=f.grupos.find(g=>!(Number(g.cant)>0)||g.ids.length<Number(g.cant));if(mal)return flash(`En "${mal.nombre||'el tipo'}": poné cuántos elige el cliente y tildá al menos esa cantidad de perfumes`)}
    const alto=(p.tipo??'oferta')==='oferta'?undefined:items.find(x=>f.ids.includes(x.id)&&pr>=x.price);
    if(alto)return flash('El precio tiene que ser menor al de '+alto.name+' ('+money(alto.price)+')');
    setBusy(true);
    const row={name:f.name.trim(),prices:(p.tipo??'oferta')==='oferta'?{}:Object.fromEntries(f.ids.map(i=>[i,pr])),precio:(p.tipo??'oferta')==='oferta'?pr:null,cantidad:null,grupos:esO?(mis?[{nombre:'Frascos',cantidad:nf,ids:[],azar:true},{nombre:'Tubitos',cantidad:nt,ids:[],azar:true}].filter(g=>g.cantidad>0):f.grupos.map(g=>({nombre:g.nombre.trim()||'Perfumes',cantidad:Number(g.cant),ids:g.ids}))):null,product_ids:ids,ends_at:f.ends?new Date(f.ends).toISOString():null,starts_at:f.starts?new Date(f.starts).toISOString():null,tipo:p.tipo??'oferta',images:f.images,active:f.active};
    const{error}=p.id?await sb.from('promos').update(row).eq('id',p.id):await sb.from('promos').insert(row);
    setBusy(false);if(error)return flash('Error: '+error.message);flash('Guardado ✓');done();
  };
  const t=p.tipo??'oferta';
  return <form onSubmit={save} className="space-y-4">
    <h2 className="font-serif text-2xl font-semibold">{p.id?'Editar':'Crear'} {t}</h2>
    <label className="block text-sm"><span className="mb-1 block text-neutral-600">Nombre (ej: Dúo Especial)</span><input className={inp} required value={f.name} onChange={e=>setF({...f,name:e.target.value})}/></label>
    <label className="block text-sm"><span className="mb-1 block text-neutral-600">{t==='oferta'?'Cuánto sale la oferta (precio total, ARS)':'Precio de cada perfume (ARS)'}</span><input className={inp} required type="number" min="1" inputMode="decimal" value={f.precio} onChange={e=>setF({...f,precio:e.target.value})}/></label>
    {t==='descuento'&&<label className="block text-sm"><span className="mb-1 block text-neutral-600">Empieza el (los clientes lo ven como próximamente, con cronómetro)</span><input className={inp} type="datetime-local" value={f.starts} onChange={e=>setF({...f,starts:e.target.value})}/></label>}
    <label className="block text-sm"><span className="mb-1 block text-neutral-600">Termina el (para el temporizador; dejalo vacío si no tiene fin)</span><input className={inp} type="datetime-local" value={f.ends} onChange={e=>setF({...f,ends:e.target.value})}/></label>
    <div className="text-sm"><span className="mb-1 block text-neutral-600">Fotos (por ejemplo, tu imagen que dice el descuento)</span><input className={inp} type="file" accept="image/*" multiple onChange={e=>subir(e.target.files)}/><div className="mt-2 flex flex-wrap gap-2">{f.images.map(u=><div key={u} className="relative h-24 w-32 bg-neutral-100"><img src={u} alt="" className="h-full w-full object-cover"/><button type="button" aria-label="Quitar foto" className="absolute right-0 top-0 bg-black px-2 text-white" onClick={()=>setF({...f,images:f.images.filter(i=>i!==u)})}>✕</button></div>)}</div></div>
    <label className="flex items-center gap-3"><input type="checkbox" className="h-5 w-5" checked={f.active} onChange={e=>setF({...f,active:e.target.checked})}/>Activa</label>
    {t==='oferta'&&<label className="flex items-center gap-3 text-sm"><input type="checkbox" className="h-5 w-5" checked={f.azar} onChange={e=>setF({...f,azar:e.target.checked})}/>Mystery Box: el cliente no elige, los perfumes son sorpresa</label>}
    {t==='oferta'&&f.azar?<div className="grid grid-cols-2 gap-3 text-sm">
      <label><span className="mb-1 block text-neutral-600">Cuántos frascos</span><input className={inp} type="number" min="0" step="1" inputMode="numeric" value={f.fr} onChange={e=>setF({...f,fr:e.target.value})}/></label>
      <label><span className="mb-1 block text-neutral-600">Cuántos tubitos</span><input className={inp} type="number" min="0" step="1" inputMode="numeric" value={f.tu} onChange={e=>setF({...f,tu:e.target.value})}/></label>
    </div>:t==='oferta'?<div className="space-y-6">
      {f.grupos.map((g,i)=><div key={i} className="space-y-3 border border-neutral-200 p-4 text-sm">
        <div className="flex gap-2"><label className="flex-1"><span className="mb-1 block text-neutral-600">Tipo (ej: Tubitos, Frasco)</span><input className={inp} value={g.nombre} onChange={e=>setG(i,{nombre:e.target.value})}/></label><label className="w-32"><span className="mb-1 block text-neutral-600">Cuántos elige</span><input className={inp} type="number" min="1" inputMode="numeric" value={g.cant} onChange={e=>setG(i,{cant:e.target.value})}/></label></div>
        <div className="flex items-center justify-between"><span className="text-neutral-600">Perfumes entre los que elige ({g.ids.length})</span><span className="flex gap-2"><button type="button" className="border border-neutral-300 px-3 py-2" onClick={()=>setG(i,{ids:items.map(x=>x.id)})}>Todos</button><button type="button" className="border border-neutral-300 px-3 py-2" onClick={()=>setG(i,{ids:[]})}>Ninguno</button></span></div>
        <div className="flex flex-wrap gap-2">{['Tubitos','Frascos'].map(c=><button key={c} type="button" className="border border-black px-3 py-2" onClick={()=>setG(i,{ids:items.filter(x=>x.categories.includes(c)).map(x=>x.id),...(g.nombre.trim()?{}:{nombre:c})})}>Solo {c} ({items.filter(x=>x.categories.includes(c)).length})</button>)}</div>
        <div className="max-h-72 divide-y divide-neutral-100 overflow-y-auto border border-neutral-300 px-3">{items.map(x=><label key={x.id} className="flex items-center gap-3 py-2"><input type="checkbox" className="h-5 w-5 shrink-0" checked={g.ids.includes(x.id)} onChange={()=>setG(i,{ids:g.ids.includes(x.id)?g.ids.filter(j=>j!==x.id):[...g.ids,x.id]})}/><img src={x.images[0]} alt="" className="h-12 w-9 shrink-0 bg-neutral-100 object-cover"/><span className="min-w-0 flex-1 truncate">{x.name}</span><span className="text-neutral-500">{money(x.price)}</span></label>)}</div>
        {f.grupos.length>1&&<button type="button" className="text-red-700" onClick={()=>setF({...f,grupos:f.grupos.filter((_,k)=>k!==i)})}>Quitar este tipo</button>}
      </div>)}
      <button type="button" className="border border-neutral-300 px-4 py-3 text-sm" onClick={()=>setF({...f,grupos:[...f.grupos,{nombre:'',cant:'',ids:[]}]})}>+ Agregar otro tipo (ej: 2 tubitos y 1 frasco)</button>
    </div>:<><div className="text-sm"><div className="mb-2 flex items-center justify-between"><span className="text-neutral-600">{t==='oferta'?'Perfumes entre los que el cliente puede elegir':'Perfumes que entran'} ({f.ids.length})</span>
      <span className="flex gap-2"><button type="button" className="border border-neutral-300 px-3 py-2" onClick={()=>setF({...f,ids:items.map(x=>x.id)})}>Todos</button><button type="button" className="border border-neutral-300 px-3 py-2" onClick={()=>setF({...f,ids:[]})}>Ninguno</button></span></div>
      <div className="max-h-96 divide-y divide-neutral-100 overflow-y-auto border border-neutral-300 px-3">{items.map(x=><label key={x.id} className="flex items-center gap-3 py-2">
        <input type="checkbox" className="h-5 w-5 shrink-0" checked={f.ids.includes(x.id)} onChange={()=>toggle(x.id)}/>
        <img src={x.images[0]} alt="" className="h-12 w-9 shrink-0 bg-neutral-100 object-cover"/>
        <span className="min-w-0 flex-1 truncate">{x.name}</span><span className="text-neutral-500">{money(x.price)}</span>
      </label>)}</div></div>
    </>}
    <div className="flex gap-2"><button className={btn} disabled={busy}>{busy?'Guardando…':'Guardar cambios'}</button><button type="button" className="border border-neutral-300 px-4 py-3 text-sm" onClick={cancel}>Cancelar</button></div>
  </form>;
}

export function AdminRegalo({flash}:{flash:(t:string)=>void}){
  const[g,setG]=useState<{percent:string;cupos:string;desde:string;hasta:string;active:boolean}|null>(null);
  const[usados,setUsados]=useState(0);
  const load=async()=>{
    const[a,b]=await Promise.all([sb.from('regalo').select('*').eq('id',1).single(),sb.from('regalo_claims').select('device',{count:'exact',head:true})]);
    if(a.data)setG({percent:String(a.data.percent),cupos:String(a.data.cupos),desde:toLocal(a.data.desde),hasta:toLocal(a.data.hasta),active:a.data.active});
    setUsados(b.count??0);
  };
  useEffect(()=>{load()},[]);
  if(!g)return <p className="text-neutral-500">Cargando…</p>;
  const save=async(ev:FormEvent)=>{ev.preventDefault();const{error}=await sb.from('regalo').upsert({id:1,percent:Number(g.percent),cupos:Number(g.cupos),desde:new Date(g.desde).toISOString(),hasta:new Date(g.hasta).toISOString(),active:g.active});flash(error?'Error: '+error.message:'Guardado ✓')};
  const reset=async()=>{if(!confirm('¿Reiniciar los cupos usados?'))return;const{error}=await sb.from('regalo_claims').delete().neq('device','');flash(error?'Error: '+error.message:'Cupos reiniciados ✓');load()};
  return <form onSubmit={save} className="space-y-4">
    <p className="text-sm text-neutral-600">Desde la fecha de "Desde", las primeras personas que entran a la página reciben el descuento en todo, hasta la fecha de "Vale hasta". Cupos usados: <b>{usados} de {g.cupos}</b></p>
    {([['percent','Descuento (%)','number'],['cupos','Cantidad de personas','number'],['desde','Desde','datetime-local'],['hasta','Vale hasta','datetime-local']] as const).map(([k,t,ty])=><label key={k} className="block text-sm"><span className="mb-1 block text-neutral-600">{t}</span><input className={inp} type={ty} required value={g[k]} onChange={e=>setG({...g,[k]:e.target.value})}/></label>)}
    <label className="flex items-center gap-3"><input type="checkbox" className="h-5 w-5" checked={g.active} onChange={e=>setG({...g,active:e.target.checked})}/>Regalo activo</label>
    <div className="flex gap-2"><button className={btn}>Guardar cambios</button><button type="button" className="border border-neutral-300 px-4 py-3 text-sm" onClick={reset}>Reiniciar cupos</button></div>
  </form>;
}
