import {PointerEvent,useState} from 'react';
import {Product,Promo,Settings,enOferta,gruposDe,money,precio,wa} from './lib';

export function Price({p}:{p:Product}){
  return enOferta(p)?<><span className="mr-2 text-neutral-400 line-through">{money(p.price)}</span><span className="text-red-700">{money(p.offer_price as number)}</span></>:<>{money(p.price)}</>;
}

export function Detail({p,s,onClose,onAdd}:{p:Product;s:Settings;onClose:()=>void;onAdd:(id:string)=>void}){
  const[i,setI]=useState(0),[zoom,setZoom]=useState(false),[o,setO]=useState('50% 50%'),[added,setAdded]=useState(false);
  const move=(e:PointerEvent<HTMLDivElement>)=>{if(!zoom)return;const r=e.currentTarget.getBoundingClientRect();setO(`${(e.clientX-r.left)/r.width*100}% ${(e.clientY-r.top)/r.height*100}%`)};
  const add=()=>{onAdd(p.id);setAdded(true);setTimeout(()=>setAdded(false),1500)};
  return <div className="fixed inset-0 z-40 overflow-y-auto bg-white">
    <button onClick={onClose} className="fixed right-4 top-4 z-50 bg-black px-4 py-3 text-sm text-white">Cerrar ✕</button>
    <div className="mx-auto grid max-w-5xl gap-8 p-4 pt-20 md:grid-cols-2">
      <div>
        <div onPointerMove={move} onClick={()=>setZoom(!zoom)} className={`aspect-[3/4] overflow-hidden bg-neutral-100 ${zoom?'cursor-zoom-out touch-none':'cursor-zoom-in'}`}>
          {p.images[i]&&<img src={p.images[i]} alt={p.name} className="h-full w-full object-contain transition-transform duration-200" style={{transform:zoom?'scale(2.5)':'none',transformOrigin:o}}/>}
        </div>
        <p className="mt-2 text-xs text-neutral-500">{zoom?'Tocá para alejar. Mové el dedo para recorrer la foto.':'Tocá la foto para acercar'}</p>
        {p.images.length>1&&<div className="mt-3 flex gap-2 overflow-x-auto">{p.images.map((u,k)=><img key={u} src={u} alt="" onClick={()=>{setI(k);setZoom(false)}} className={`h-20 w-16 shrink-0 cursor-pointer object-cover ${k===i?'ring-2 ring-black':'opacity-60'}`}/>)}</div>}
      </div>
      <div>
        <p className="text-sm text-neutral-500">{p.brand}</p>
        <h2 className="font-serif text-4xl font-semibold leading-tight">{p.name}</h2>
        <p className="mt-2 text-sm text-neutral-500">{p.categories.join(', ')}</p>
        <p className="mt-4 text-2xl"><Price p={p}/></p>
        <p className="mt-4 whitespace-pre-line text-neutral-700">{p.description}</p>
        {p.available?<button onClick={add} className="mt-6 block w-full bg-black py-4 text-white">{added?'Agregado ✓':'Agregar al carrito'}</button>:<p className="mt-6 bg-neutral-100 py-4 text-center">Agotado</p>}
        {s.whatsapp&&<a href={wa(s,`Hola, estoy interesado en el perfume ${p.name}. ¿Me podrías brindar más información?`)} target="_blank" rel="noreferrer" className="mt-2 block border border-black py-4 text-center">Consultar por WhatsApp</a>}
      </div>
    </div>
  </div>;
}

export function CartPanel({products,cart,setQty,clear,s,onClose,nota,lines=[],rmPack}:{lines?:{key:string;promo:Promo;ids:string[];g?:string[][]}[];rmPack?:(k:string)=>void;nota?:string;products:Product[];cart:Record<string,number>;setQty:(id:string,n:number)=>void;clear:()=>void;s:Settings;onClose:()=>void}){
  const rows=products.filter(p=>cart[p.id]&&p.available);
  const total=rows.reduce((a,p)=>a+precio(p)*cart[p.id],0)+lines.reduce((a,l)=>a+Number(l.promo.precio),0);
  const nombres=(ids:string[])=>ids.length?products.filter(p=>ids.includes(p.id)).map(p=>p.name).join(' + '):'perfumes a elegir';
  const detalle=(l:{promo:Promo;ids:string[];g?:string[][]}):string=>l.g?gruposDe(l.promo).map((gr,i)=>gr.azar?`${gr.cantidad} ${gr.nombre} sorpresa`:`${gr.nombre}: ${nombres(l.g?.[i]??[])}`).join(' · '):nombres(l.ids);
  const msg=`Hola, quiero hacer este pedido:\n${rows.map(p=>`• ${cart[p.id]} x ${p.name} (${p.brand}) - ${money(precio(p)*cart[p.id])}`).join('\n')}${lines.map(l=>`\n• Oferta ${l.promo.name} (${detalle(l)}) - ${money(Number(l.promo.precio))}`).join('')}\nTotal: ${money(total)}${nota?'\n'+nota:''}`;
  return <div className="fixed inset-0 z-40 flex justify-end bg-black/40" onClick={onClose}>
    <aside onClick={e=>e.stopPropagation()} className="flex h-full w-full max-w-md flex-col bg-white p-4">
      <div className="flex items-center justify-between"><h2 className="font-serif text-2xl font-semibold">Tu carrito</h2><button onClick={onClose} className="px-3 py-2">✕</button></div>
      <div className="mt-4 flex-1 divide-y divide-neutral-200 overflow-y-auto">
        {!rows.length&&!lines.length&&<p className="py-10 text-center text-neutral-500">Todavía no agregaste perfumes.</p>}
        {lines.map(l=><div key={l.key} className="flex items-center gap-3 py-3"><div className="min-w-0 flex-1"><p className="font-medium">Oferta {l.promo.name}</p><p className="text-sm text-neutral-500">{money(Number(l.promo.precio))} · {detalle(l)}</p></div><button className="px-3 py-2 text-sm text-neutral-500" onClick={()=>rmPack?.(l.key)}>Quitar</button></div>)}
        {rows.map(p=><div key={p.id} className="flex items-center gap-3 py-3">
          <img src={p.images[0]} alt="" className="h-16 w-12 bg-neutral-100 object-cover"/>
          <div className="min-w-0 flex-1"><p className="truncate font-medium">{p.name}</p><p className="text-sm text-neutral-500"><Price p={p}/></p></div>
          <div className="flex items-center gap-2"><button className="h-9 w-9 border border-neutral-300" onClick={()=>setQty(p.id,cart[p.id]-1)}>−</button><span>{cart[p.id]}</span><button className="h-9 w-9 border border-neutral-300" onClick={()=>setQty(p.id,cart[p.id]+1)}>+</button></div>
        </div>)}
      </div>
      {rows.length+lines.length>0&&<div className="border-t border-neutral-200 pt-4">
        <p className="mb-3 flex justify-between text-lg"><span>Total</span><span>{money(total)}</span></p>
        {s.whatsapp&&<a href={wa(s,msg)} target="_blank" rel="noreferrer" className="block bg-black py-4 text-center text-white">Enviar pedido por WhatsApp</a>}
        <button onClick={clear} className="mt-2 w-full py-3 text-sm text-neutral-500">Vaciar carrito</button>
      </div>}
    </aside>
  </div>;
}

export function PackPicker({v,items,azar=false,onClose,onConfirm}:{v:Promo;items:Product[];azar?:boolean;onClose:()=>void;onConfirm:(g:string[][])=>void}){
  const gs=gruposDe(v);
  const sortear=():string[][]=>{const usados=new Set<string>();return gs.map(g=>{const pool=items.filter(p=>g.ids.includes(p.id)&&!usados.has(p.id)).map(p=>p.id);for(let i=pool.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));const t=pool[i];pool[i]=pool[j];pool[j]=t}const r=pool.slice(0,g.cantidad||1);r.forEach(id=>usados.add(id));return r})};
  const[sel,setSel]=useState<string[][]>(()=>azar?sortear():gs.map(()=>[]));
  const toggle=(i:number,id:string)=>setSel(x=>x.map((a,k)=>k!==i?a:a.includes(id)?a.filter(j=>j!==id):(gs[i].cantidad&&a.length>=gs[i].cantidad?a:[...a,id])));
  const falta=gs.reduce((t,g,i)=>t+(g.cantidad?g.cantidad-sel[i].length:(sel[i].length?0:1)),0);
  return <div className="fixed inset-0 z-40 overflow-y-auto bg-white">
    <button onClick={onClose} className="fixed right-4 top-4 z-50 bg-black px-4 py-3 text-sm text-white">Cerrar ✕</button>
    <div className="mx-auto max-w-5xl p-4 pt-20">
      <h2 className="font-serif text-3xl font-semibold">{azar?'🎁 ¡Te tocaron estos perfumes!':v.name}</h2>
      <p className="mt-1 text-neutral-600">{azar&&v.name+' · '}{money(Number(v.precio))}</p>
      {gs.map((g,i)=><div key={i} className="mt-8">
        <h3 className="font-serif text-2xl">{azar?g.nombre:g.cantidad?`Elegí ${g.cantidad} ${g.nombre}`:`Elegí tus ${g.nombre}`} {!azar&&<span className="text-base text-neutral-500">({sel[i].length}{g.cantidad?`/${g.cantidad}`:''})</span>}</h3>
        <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">{items.filter(p=>g.ids.includes(p.id)&&(!azar||sel[i].includes(p.id))).map(p=><button key={p.id} disabled={azar} onClick={()=>toggle(i,p.id)} className={`text-left ${sel[i].includes(p.id)?'ring-4 ring-black':'opacity-80'}`}><div className="aspect-[3/4] overflow-hidden bg-neutral-100">{p.images[0]&&<img src={p.images[0]} alt={p.name} loading="lazy" className="h-full w-full object-cover"/>}</div><p className="mt-1 text-sm">{sel[i].includes(p.id)?'✓ ':''}{p.name}</p></button>)}</div>
      </div>)}
      <div className="sticky bottom-0 mt-6 flex gap-2 bg-white py-4">{azar&&<button onClick={()=>setSel(sortear())} className="border border-black px-4 py-4">Sortear de nuevo</button>}<button disabled={falta>0} onClick={()=>onConfirm(sel)} className="block flex-1 bg-black py-4 text-white disabled:opacity-40">{falta>0?(falta===1?'Te falta elegir 1 perfume':`Te faltan elegir ${falta} perfumes`):'Agregar al carrito'}</button></div>
    </div></div>;
}
