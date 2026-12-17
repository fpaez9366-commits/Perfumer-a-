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
      <div className="min-w-0 flex-1"><p className="font-medium">{x.name} · {x.discount}% de descuento</p>
        <p className="text-sm text-neutral-500">{x.product_ids.length} perfumes · {x.ends_at?`termina ${new Date(x.ends_at).toLocaleString('es-AR')}`:'sin fecha de fin'} · {promoVigente(x)?'Activa':'Inactiva'}</p></div>
      <div className="flex gap-2 text-sm"><button className="border border-neutral-300 px-3 py-2" onClick={()=>setE(x)}>Editar</button><button className="border border-red-300 px-3 py-2 text-red-700" onClick={()=>del(x)}>Eliminar</button></div>
    </li>)}</ul>
  </>;
}

function PromoForm({p,items,flash,done,cancel}:{p:Partial<Promo>;items:Product[];flash:(t:string)=>void;done:()=>void;cancel:()=>void}){
  const[f,setF]=useState({name:p.name??'',discount:p.discount==null?'':String(p.discount),ends:p.ends_at?toLocal(p.ends_at):'',active:p.active??true,ids:p.product_ids??[]});
  const[busy,setBusy]=useState(false);
  const d=Number(f.discount);
  const toggle=(id:string)=>setF(x=>({...x,ids:x.ids.includes(id)?x.ids.filter(i=>i!==id):[...x.ids,id]}));
  const save=async(ev:FormEvent)=>{
    ev.preventDefault();
    if(!(d>0&&d<100))return flash('El descuento tiene que estar entre 1 y 99');
    if(!f.ids.length)return flash('Elegí al menos un perfume');
    setBusy(true);
    const row={name:f.name.trim(),discount:d,ends_at:f.ends?new Date(f.ends).toISOString():null,active:f.active,product_ids:f.ids};
    const{error}=p.id?await sb.from('promos').update(row).eq('id',p.id):await sb.from('promos').insert(row);
    setBusy(false);if(error)return flash('Error: '+error.message);flash('Guardado ✓');done();
  };
  return <form onSubmit={save} className="space-y-4">
    <h2 className="font-serif text-2xl font-semibold">{p.id?'Editar oferta':'Crear oferta'}</h2>
    <label className="block text-sm"><span className="mb-1 block text-neutral-600">Nombre de la oferta (ej: Ofertas de Navidad)</span><input className={inp} required value={f.name} onChange={e=>setF({...f,name:e.target.value})}/></label>
    <label className="block text-sm"><span className="mb-1 block text-neutral-600">Descuento (%)</span><input className={inp} required type="number" min="1" max="99" inputMode="decimal" value={f.discount} onChange={e=>setF({...f,discount:e.target.value})}/></label>
    <label className="block text-sm"><span className="mb-1 block text-neutral-600">Termina el (para el temporizador; dejalo vacío si no tiene fin)</span><input className={inp} type="datetime-local" value={f.ends} onChange={e=>setF({...f,ends:e.target.value})}/></label>
    <label className="flex items-center gap-3"><input type="checkbox" className="h-5 w-5" checked={f.active} onChange={e=>setF({...f,active:e.target.checked})}/>Oferta activa</label>
    <div className="text-sm"><div className="mb-2 flex items-center justify-between"><span className="text-neutral-600">Perfumes en esta oferta ({f.ids.length})</span>
      <span className="flex gap-2"><button type="button" className="border border-neutral-300 px-3 py-2" onClick={()=>setF({...f,ids:items.map(x=>x.id)})}>Todos</button><button type="button" className="border border-neutral-300 px-3 py-2" onClick={()=>setF({...f,ids:[]})}>Ninguno</button></span></div>
      <div className="max-h-96 divide-y divide-neutral-100 overflow-y-auto border border-neutral-300 px-3">{items.map(x=><label key={x.id} className="flex items-center gap-3 py-2">
        <input type="checkbox" className="h-5 w-5 shrink-0" checked={f.ids.includes(x.id)} onChange={()=>toggle(x.id)}/>
        <img src={x.images[0]} alt="" className="h-12 w-9 shrink-0 bg-neutral-100 object-cover"/>
        <span className="min-w-0 flex-1 truncate">{x.name}</span>
        <span className="text-neutral-500">{money(x.price)}{d>0&&d<100&&f.ids.includes(x.id)&&<b className="ml-1 text-red-700">→ {money(Math.round(x.price*(1-d/100)))}</b>}</span>
      </label>)}</div></div>
    <div className="flex gap-2"><button className={btn} disabled={busy}>{busy?'Guardando…':'Guardar cambios'}</button><button type="button" className="border border-neutral-300 px-4 py-3 text-sm" onClick={cancel}>Cancelar</button></div>
  </form>;
}
