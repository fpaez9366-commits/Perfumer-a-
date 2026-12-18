import {FormEvent,useEffect,useState} from 'react';
import {Product,Promo,money,promoVigente,sb} from './lib';

const inp='w-full border border-neutral-300 px-3 py-3 text-base outline-none focus:border-black';
const btn='bg-black px-4 py-3 text-sm text-white disabled:opacity-50';
const toLocal=(iso:string)=>{const d=new Date(iso);d.setMinutes(d.getMinutes()-d.getTimezoneOffset());return d.toISOString().slice(0,16)};

export function Timer({to}:{to:string}){
  const[now,setNow]=useState(Date.now());
  useEffect(()=>{const t=setInterval(()=>setNow(Date.now()),1000);return()=>clearInterval(t)},[]);
  const ms=new Date(to).getTime()-now;
  useEffect(()=>{if(ms<=0)location.reload()},[ms<=0]);
  if(ms<=0)return null;
  const box=(n:number,l:string)=><div className="w-14 bg-black py-1 text-center text-white"><div className="text-xl font-semibold">{String(n).padStart(2,'0')}</div><div className="text-[10px]">{l}</div></div>;
  return <div className="flex items-center gap-2"><span className="text-sm text-neutral-600">Termina en</span>{box(Math.floor(ms/864e5),'días')}{box(Math.floor(ms/36e5)%24,'horas')}{box(Math.floor(ms/6e4)%60,'min')}{box(Math.floor(ms/1e3)%60,'seg')}</div>;
}

export function AdminOfertas({items,promos,flash,reload}:{items:Product[];promos:Promo[];flash:(t:string)=>void;reload:()=>void}){
  const[e,setE]=useState<Partial<Promo>|null>(null);
  const del=async(x:Promo)=>{if(!confirm(`¿Eliminar la oferta ${x.name}?`))return;const{error}=await sb.from('promos').delete().eq('id',x.id);if(error)return flash('Error: '+error.message);flash('Eliminada ✓');reload()};
  if(e)return <PromoForm key={e.id??'nueva'} p={e} items={items} flash={flash} done={()=>{setE(null);reload()}} cancel={()=>setE(null)}/>;
  return <>
    <button className={btn+' mb-4'} onClick={()=>setE({})}>Crear oferta</button>
    {!promos.length&&<p className="py-10 text-center text-neutral-500">Todavía no creaste ofertas.</p>}
    <ul className="divide-y divide-neutral-200">{promos.map(x=><li key={x.id} className="flex flex-wrap items-center gap-3 py-3">
      <div className="min-w-0 flex-1"><p className="font-medium">{x.name}</p>
        <p className="text-sm text-neutral-500">{x.product_ids.length} perfumes · {x.ends_at?`termina ${new Date(x.ends_at).toLocaleString('es-AR')}`:'sin fecha de fin'} · {promoVigente(x)?'Activa':'Inactiva'}</p></div>
      <div className="flex gap-2 text-sm"><button className="border border-neutral-300 px-3 py-2" onClick={()=>setE(x)}>Editar</button><button className="border border-red-300 px-3 py-2 text-red-700" onClick={()=>del(x)}>Eliminar</button></div>
    </li>)}</ul>
  </>;
}

function PromoForm({p,items,flash,done,cancel}:{p:Partial<Promo>;items:Product[];flash:(t:string)=>void;done:()=>void;cancel:()=>void}){
  const[f,setF]=useState({name:p.name??'',ends:p.ends_at?toLocal(p.ends_at):'',active:p.active??true,prices:Object.fromEntries(Object.entries(p.prices??{}).map(([k,v])=>[k,String(v)])) as Record<string,string>});
  const[busy,setBusy]=useState(false);
  const toggle=(id:string)=>setF(x=>{const n={...x.prices};if(id in n)delete n[id];else n[id]='';return{...x,prices:n}});
  const setPrice=(id:string,v:string)=>setF(x=>({...x,prices:{...x.prices,[id]:v}}));
  const save=async(ev:FormEvent)=>{
    ev.preventDefault();
    const ids=Object.keys(f.prices);
    if(!ids.length)return flash('Elegí al menos un perfume');
    const sel=items.filter(x=>x.id in f.prices);
    const falta=sel.find(x=>!(Number(f.prices[x.id])>0));
    if(falta)return flash('Poné el precio de oferta de '+falta.name);
    const alto=sel.find(x=>Number(f.prices[x.id])>=x.price);
    if(alto)return flash('El precio de oferta de '+alto.name+' tiene que ser menor a '+money(alto.price));
    setBusy(true);
    const row={name:f.name.trim(),prices:Object.fromEntries(ids.map(i=>[i,Number(f.prices[i])])),product_ids:ids,ends_at:f.ends?new Date(f.ends).toISOString():null,active:f.active};
    const{error}=p.id?await sb.from('promos').update(row).eq('id',p.id):await sb.from('promos').insert(row);
    setBusy(false);if(error)return flash('Error: '+error.message);flash('Guardado ✓');done();
  };
  return <form onSubmit={save} className="space-y-4">
    <h2 className="font-serif text-2xl font-semibold">{p.id?'Editar oferta':'Crear oferta'}</h2>
    <label className="block text-sm"><span className="mb-1 block text-neutral-600">Nombre de la oferta (ej: Ofertas de Navidad)</span><input className={inp} required value={f.name} onChange={e=>setF({...f,name:e.target.value})}/></label>
    <label className="block text-sm"><span className="mb-1 block text-neutral-600">Termina el (para el temporizador; dejalo vacío si no tiene fin)</span><input className={inp} type="datetime-local" value={f.ends} onChange={e=>setF({...f,ends:e.target.value})}/></label>
    <label className="flex items-center gap-3"><input type="checkbox" className="h-5 w-5" checked={f.active} onChange={e=>setF({...f,active:e.target.checked})}/>Oferta activa</label>
    <div className="text-sm"><div className="mb-2 flex items-center justify-between"><span className="text-neutral-600">Tildá los perfumes y poné su precio de oferta ({Object.keys(f.prices).length})</span>
      <span className="flex gap-2"><button type="button" className="border border-neutral-300 px-3 py-2" onClick={()=>setF({...f,prices:Object.fromEntries(items.map(x=>[x.id,f.prices[x.id]??'']))})}>Todos</button><button type="button" className="border border-neutral-300 px-3 py-2" onClick={()=>setF({...f,prices:{}})}>Ninguno</button></span></div>
      <div className="max-h-96 divide-y divide-neutral-100 overflow-y-auto border border-neutral-300 px-3">{items.map(x=>{const on=x.id in f.prices;return <div key={x.id} className="flex items-center gap-3 py-2">
        <input type="checkbox" className="h-5 w-5 shrink-0" checked={on} onChange={()=>toggle(x.id)} aria-label={x.name}/>
        <img src={x.images[0]} alt="" className="h-12 w-9 shrink-0 bg-neutral-100 object-cover"/>
        <span className="min-w-0 flex-1"><span className="block truncate">{x.name}</span><span className="text-neutral-500">Precio normal {money(x.price)}</span></span>
        {on&&<input className="w-28 border border-neutral-300 px-2 py-2" type="number" min="1" inputMode="decimal" placeholder="Precio oferta" value={f.prices[x.id]} onChange={e=>setPrice(x.id,e.target.value)}/>}
      </div>})}</div></div>
    <div className="flex gap-2"><button className={btn} disabled={busy}>{busy?'Guardando…':'Guardar cambios'}</button><button type="button" className="border border-neutral-300 px-4 py-3 text-sm" onClick={cancel}>Cancelar</button></div>
  </form>;
}
