import {FormEvent,useEffect,useState} from 'react';
import {Product,sb} from './lib';

type Opinion={id:string;nombre:string|null;estrellas:number;texto:string;aprobada:boolean};
const inp='w-full border border-neutral-300 px-3 py-3 text-base outline-none focus:border-black';
const btn='border border-neutral-300 px-3 py-2';
const est=(n:number)=>'★'.repeat(n)+'☆'.repeat(5-n);

export function OpinionesPublic(){
  const[l,setL]=useState<Opinion[]>([]),[f,setF]=useState({nombre:'',estrellas:5,texto:''}),[msg,setMsg]=useState('');
  useEffect(()=>{sb.from('opiniones').select('*').eq('aprobada',true).order('created_at',{ascending:false}).limit(12).then(({data})=>setL((data??[]) as Opinion[]))},[]);
  const enviar=async(ev:FormEvent)=>{ev.preventDefault();const{error}=await sb.from('opiniones').insert({nombre:f.nombre.trim()||null,estrellas:f.estrellas,texto:f.texto.trim()});if(error)return setMsg('No pudimos enviarla, probá de nuevo.');setMsg('¡Gracias! Tu opinión se publica cuando la revisamos.');setF({nombre:'',estrellas:5,texto:''})};
  const prom=l.length?l.reduce((a,o)=>a+o.estrellas,0)/l.length:0;
  return <section id="opiniones" className="mx-auto max-w-7xl px-4 py-12">
    <h2 className="mb-6 font-serif text-3xl font-semibold">Opiniones{l.length>0&&<span className="ml-3 text-xl font-normal text-neutral-600">★ {prom.toFixed(1)} ({l.length})</span>}</h2>
    {l.length>0&&<div className="mb-8 grid gap-4 md:grid-cols-3">{l.map(o=><div key={o.id} className="border border-neutral-200 p-4"><p>{est(o.estrellas)}</p><p className="mt-2 text-neutral-700">{o.texto}</p><p className="mt-2 text-sm text-neutral-500">{o.nombre||'Cliente'}</p></div>)}</div>}
    <form onSubmit={enviar} className="max-w-xl space-y-3"><p className="font-medium">Dejá tu opinión</p>
      <input className={inp} placeholder="Tu nombre (opcional)" maxLength={40} value={f.nombre} onChange={e=>setF({...f,nombre:e.target.value})}/>
      <select className={inp} value={f.estrellas} onChange={e=>setF({...f,estrellas:Number(e.target.value)})}>{[5,4,3,2,1].map(n=><option key={n} value={n}>{est(n)}</option>)}</select>
      <textarea className={inp} rows={3} required minLength={3} maxLength={500} placeholder="Contanos qué te pareció" value={f.texto} onChange={e=>setF({...f,texto:e.target.value})}/>
      <button className="bg-black px-6 py-3 text-white">Enviar opinión</button>{msg&&<p className="text-sm text-neutral-600">{msg}</p>}
    </form>
  </section>;
}

export function AdminOpiniones({flash}:{flash:(t:string)=>void}){
  const[l,setL]=useState<Opinion[]>([]);
  const load=()=>sb.from('opiniones').select('*').order('created_at',{ascending:false}).then(({data})=>setL((data??[]) as Opinion[]));
  useEffect(()=>{load()},[]);
  const pub=async(o:Opinion)=>{const{error}=await sb.from('opiniones').update({aprobada:!o.aprobada}).eq('id',o.id);flash(error?'Error: '+error.message:'Guardado ✓');load()};
  const del=async(o:Opinion)=>{if(!confirm('¿Eliminar esta opinión?'))return;const{error}=await sb.from('opiniones').delete().eq('id',o.id);flash(error?'Error: '+error.message:'Eliminada ✓');load()};
  return <>{!l.length&&<p className="py-10 text-center text-neutral-500">Todavía no hay opiniones.</p>}
    <ul className="divide-y divide-neutral-200">{l.map(o=><li key={o.id} className="flex flex-wrap items-start gap-3 py-3">
      <div className="min-w-0 flex-1"><p className="font-medium">{est(o.estrellas)} {o.nombre||'Anónimo'} <span className="text-sm font-normal text-neutral-500">· {o.aprobada?'Publicada':'Pendiente'}</span></p><p className="text-sm text-neutral-700">{o.texto}</p></div>
      <div className="flex gap-2 text-sm"><button className={btn} onClick={()=>pub(o)}>{o.aprobada?'Ocultar':'Publicar'}</button><button className={btn+' border-red-300 text-red-700'} onClick={()=>del(o)}>Eliminar</button></div>
    </li>)}</ul></>;
}

export function AdminStats({items}:{items:Product[]}){
  const[s,setS]=useState<any>(null),[err,setErr]=useState('');
  useEffect(()=>{sb.rpc('estadisticas').then(({data,error})=>{if(error)setErr(error.message);else setS(data)})},[]);
  if(err)return <p className="text-red-700">No se pudieron cargar las estadísticas: {err}</p>;
  if(!s)return <p className="text-neutral-500">Cargando…</p>;
  const dias:{dia:string;visitas:number;unicos:number}[]=s.por_dia??[],top:{ref:string;vistas:number;carritos:number}[]=s.top??[],a=s.acciones??{};
  const prom=dias.length?dias.reduce((x,d)=>x+d.visitas,0)/dias.length:0,max=Math.max(1,...dias.map(d=>d.visitas));
  const nombre=(id:string)=>items.find(i=>i.id===id)?.name??'(perfume borrado)';
  const card=(t:string,v:string|number)=><div className="border border-neutral-200 p-4"><div className="text-2xl font-semibold">{v}</div><div className="text-sm text-neutral-500">{t}</div></div>;
  return <div className="space-y-8">
    <div className="grid grid-cols-2 gap-3 md:grid-cols-4">{card('Visitas totales',a.visita??0)}{card('Personas distintas',s.unicos)}{card('Promedio por día',prom.toFixed(1))}{card('Visitas hoy',s.hoy)}{card('Perfumes vistos',a.ver_perfume??0)}{card('Agregados al carrito',a.carrito??0)}{card('Clics a WhatsApp',a.whatsapp??0)}{card('Pedidos enviados',a.pedido??0)}</div>
    <div><h3 className="mb-2 font-serif text-xl font-semibold">Visitas por día (últimos 30 días)</h3>
      <table className="w-full text-sm"><thead><tr className="border-b text-left text-neutral-500"><th className="py-2">Día</th><th>Visitas</th><th>Personas</th><th className="w-1/3"></th></tr></thead>
      <tbody>{[...dias].reverse().map(d=><tr key={d.dia} className="border-b border-neutral-100"><td className="py-2">{new Date(d.dia+'T12:00:00').toLocaleDateString('es-AR',{weekday:'short',day:'numeric',month:'short'})}</td><td>{d.visitas}</td><td>{d.unicos}</td><td><div className="h-3 bg-black" style={{width:`${d.visitas/max*100}%`}}/></td></tr>)}</tbody></table>
      {!dias.length&&<p className="py-4 text-neutral-500">Todavía no hay visitas registradas.</p>}</div>
    <div><h3 className="mb-2 font-serif text-xl font-semibold">Perfumes más mirados</h3>
      <table className="w-full text-sm"><thead><tr className="border-b text-left text-neutral-500"><th className="py-2">Perfume</th><th>Vistas</th><th>Al carrito</th></tr></thead>
      <tbody>{top.map(t=><tr key={t.ref} className="border-b border-neutral-100"><td className="py-2">{nombre(t.ref)}</td><td>{t.vistas}</td><td>{t.carritos}</td></tr>)}</tbody></table></div>
  </div>;
}
