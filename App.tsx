import {useEffect,useMemo,useState} from 'react';
import {Admin} from './Admin';
import {esMisterio,CATS,Product,Settings,loadAll,money,useCart,wa,enOferta,precio,Promo,Regalo,conRegalo,deviceId,sb,track,packsConRegalo,gruposDe} from './lib';
import {CartPanel,Detail,PackPicker,Price} from './Extras';
import {Countdown,GorroP,RegaloBanner,Snow,useNavidad} from './Navidad';
import {PromoImgs,Timer} from './Ofertas';
import {OpinionesPublic} from './Stats';

const sel='border border-neutral-300 bg-white px-3 py-3 text-base';
const grid='grid grid-cols-2 gap-x-3 gap-y-10 lg:grid-cols-3 xl:grid-cols-4';

function Card({p,s,open,add}:{p:Product;s:Settings;open:(p:Product)=>void;add:(id:string)=>void}){
  return <article className="group">
    <div onClick={()=>open(p)} className="relative aspect-[3/4] cursor-pointer overflow-hidden bg-neutral-100">
      {p.images[0]?<img src={p.images[0]} alt={p.name} loading="lazy" className={`h-full w-full object-cover transition duration-500 group-hover:scale-105 ${p.available?'':'opacity-40 grayscale'}`}/>:<div className="grid h-full place-items-center text-sm text-neutral-400">Sin foto</div>}
      {p.images[1]&&p.available&&<img src={p.images[1]} alt="" loading="lazy" className="absolute inset-0 h-full w-full object-cover opacity-0 transition duration-500 group-hover:opacity-100"/>}
      {!p.available&&<span className="absolute left-2 top-2 bg-black px-2 py-1 text-xs text-white">Agotado</span>}
      {p.featured&&p.available&&<span className="absolute left-2 top-2 bg-white px-2 py-1 text-xs">Destacado</span>}
      {enOferta(p)&&p.available&&<span className="absolute right-2 top-2 bg-red-700 px-2 py-1 text-xs text-white">{p.regalo?`Regalo -${p.regalo}%`:'Oferta'}</span>}
    </div>
    <p className="mt-3 text-sm text-neutral-500">{p.brand} · {p.categories.join(', ')}</p>
    <h3 onClick={()=>open(p)} className="cursor-pointer font-serif text-xl font-semibold leading-tight">{p.name}</h3>
    <p className="mt-1 line-clamp-2 text-sm text-neutral-600">{p.description}</p>
    <p className="mt-2 font-medium"><Price p={p}/></p>
    {p.available&&<button onClick={()=>add(p.id)} className="mt-3 block w-full bg-black py-3 text-sm text-white transition hover:bg-neutral-600">Agregar al carrito</button>}
    {s.whatsapp&&<a href={wa(s,`Hola, estoy interesado en el perfume ${p.name}. ¿Me podrías brindar más información?`)} target="_blank" rel="noreferrer" className="mt-2 block border border-black py-3 text-center text-sm transition hover:bg-neutral-100">Consultar por WhatsApp</a>}
  </article>;
}

function Pack({v,s,hay,onPick,onAzar,onAdd}:{v:Promo;s:Settings;hay:boolean;onPick:()=>void;onAzar:()=>void;onAdd:()=>void}){
  const msg=`Hola, quiero la oferta ${v.name} (${money(Number(v.precio))}). Quiero elegir mis perfumes.`;
  return <div className="max-w-md border border-neutral-200 p-6">
    {v.orig!=null&&<p className="text-neutral-400 line-through">{money(v.orig)}</p>}
    <p className="font-serif text-4xl font-semibold text-red-700">{money(Number(v.precio))}</p>
    {gruposDe(v).some(g=>g.cantidad>0)&&<p className="mt-1 text-sm text-neutral-600">{esMisterio(v)?'Lleva':'Elegís'}: {gruposDe(v).filter(g=>g.cantidad>0).map(g=>g.cantidad+' '+g.nombre).join(' + ')}{esMisterio(v)?' (sorpresa)':''}</p>}
    {esMisterio(v)?(hay?<button onClick={onAdd} className="mt-4 block w-full bg-black py-3 text-white">Agregar al carrito</button>:<p className="mt-4 bg-neutral-100 py-3 text-center">Agotada</p>)
    :<><button onClick={onPick} className="mt-4 block w-full bg-black py-3 text-white">Elegir mis perfumes</button>
    <button onClick={onAzar} className="mt-2 block w-full border border-red-700 py-3 text-red-700">🎁 Misterioso: que me toquen al azar</button></>}
    {s.whatsapp&&<a href={wa(s,msg)} target="_blank" rel="noreferrer" className="mt-2 block border border-black py-3 text-center">Consultar por WhatsApp</a>}
  </div>;
}

function Proximo({p,v,open}:{p:Product;v:Promo;open:(p:Product)=>void}){
  return <article className="group cursor-pointer" onClick={()=>open(p)}>
    <div className="aspect-[3/4] overflow-hidden bg-neutral-100">{p.images[0]&&<img src={p.images[0]} alt={p.name} loading="lazy" className="h-full w-full object-cover transition duration-500 group-hover:scale-105"/>}</div>
    <p className="mt-3 text-sm text-neutral-500">{p.brand}</p>
    <h3 className="font-serif text-xl font-semibold leading-tight">{p.name}</h3>
    <p className="mt-2 text-sm text-neutral-500 line-through">{money(p.price)}</p>
    <p className="font-medium text-red-700">{money(v.prices[p.id])} <span className="text-sm font-normal text-neutral-600">desde el {new Date(v.starts_at as string).toLocaleDateString('es-AR',{day:'numeric',month:'long'})}</span></p>
  </article>;
}

function Shop(){
  const[d,setD]=useState<{products:Product[];settings:Settings;vig:Promo[];prox:Promo[]}|null>(null);
  const[err,setErr]=useState(false),[menu,setMenu]=useState(false),[reg,setReg]=useState<Regalo|null>(null);
  const[q,setQ]=useState(''),[cat,setCat]=useState(''),[brand,setBrand]=useState(''),[sort,setSort]=useState('');
  const cart=useCart(),[open,setOpen]=useState<Product|null>(null),[cartOpen,setCartOpen]=useState(false),[pick,setPick]=useState<Promo|null>(null),[azar,setAzar]=useState(false);
  const nav=useNavidad();
  useEffect(()=>{loadAll().then(x=>{setD(x);document.title=x.settings.store_name}).catch(()=>setErr(true))},[]);
  useEffect(()=>{const run=()=>{sb.rpc('reclamar_regalo',{dev:deviceId()}).then(({data})=>{if(data&&data.ok)setReg({percent:Number(data.percent),hasta:data.hasta})})};run();const ms=new Date('2026-12-25T00:00:00-03:00').getTime()-Date.now();if(ms<=0)return;const t=setTimeout(run,Math.min(ms,2147483647));return()=>clearTimeout(t)},[]);
  useEffect(()=>{try{if(!sessionStorage.getItem('v')){sessionStorage.setItem('v','1');track('visita')}}catch{}const f=(e:MouseEvent)=>{const a=(e.target as HTMLElement).closest('a');if(!a)return;const h=a.getAttribute('href')||'';if(h.includes('wa.me'))track(/pedido/i.test(a.textContent||'')?'pedido':'whatsapp');else if(h==='#ofertas')track('ver_ofertas')};document.addEventListener('click',f);return()=>document.removeEventListener('click',f)},[]);
  useEffect(()=>{if(open)track('ver_perfume',open.id)},[open]);
  const list=useMemo(()=>conRegalo(d?.products??[],reg).filter(p=>(p.name+' '+p.brand).toLowerCase().includes(q.toLowerCase())&&(!cat||p.categories.includes(cat)||(cat==='Ofertas'&&enOferta(p)))&&(!brand||p.brand===brand))
    .sort((a,b)=>Number(b.featured)-Number(a.featured)||(sort==='asc'?precio(a)-precio(b):sort==='desc'?precio(b)-precio(a):0)),[d,reg,q,cat,brand,sort]);
  if(err)return <p className="p-10 text-center">No pudimos cargar el catálogo. Revisá tu conexión y recargá la página.</p>;
  if(!d)return <p className="p-10 text-center text-neutral-500">Cargando…</p>;
  const{settings:s,vig:vig0,prox}=d;const vig=packsConRegalo(vig0,reg);const ps=conRegalo(d.products,reg);
  const brands=[...new Set(ps.map(p=>p.brand))].sort();
  const feat=ps.filter(p=>p.featured&&p.available).slice(0,4),news=ps.slice(0,4);
  const arma=(l:Promo[])=>l.map(v=>({v,items:ps.filter(p=>p.available&&v.product_ids.includes(p.id))})).filter(b=>b.items.length>0||esMisterio(b.v));
  const bloques=arma(vig.filter(v=>v.tipo!=='descuento')),desc=arma(vig.filter(v=>v.tipo==='descuento')),proximos=arma(prox);
  const heroImg=(feat[0]??ps.find(p=>p.images[0]))?.images[0];
  const links:[string,string][]=[...(bloques.length?[['Ofertas','#ofertas'] as [string,string]]:[]),['Inicio','#inicio'],...(desc.length+proximos.length?[['Descuentos','#descuentos'] as [string,string]]:[]),['Destacados','#destacados'],['Novedades','#novedades'],['Catálogo','#catalogo'],['Contacto','#contacto']];
  const ig=s.instagram.replace('@','');
  return <div id="inicio">
    {nav&&<Snow/>}
    {open&&<Detail p={open} s={s} onClose={()=>setOpen(null)} onAdd={cart.add}/>}
    {pick&&<PackPicker key={pick.id+String(azar)} azar={azar} v={pick} items={ps.filter(p=>p.available&&pick.product_ids.includes(p.id))} onClose={()=>setPick(null)} onConfirm={g=>{cart.addPack(pick.id,g);setPick(null);setCartOpen(true)}}/>}
    {cartOpen&&<CartPanel lines={Object.entries(cart.pk).map(([key,x])=>({key,promo:vig.find(v=>v.id===x.promo) as Promo,ids:x.ids,g:x.g})).filter(l=>l.promo)} rmPack={cart.rmPack} products={ps} cart={cart.c} setQty={cart.setQty} clear={cart.clear} s={s} nota={reg?`Incluye el descuento de Navidad del ${reg.percent}%`:undefined} onClose={()=>setCartOpen(false)}/>}
    <header className="sticky top-0 z-20 border-b border-neutral-200 bg-white/95 backdrop-blur">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-4">
        <a href="#inicio" className="flex items-center gap-2 font-serif text-2xl font-semibold">{nav&&<GorroP/>}{s.store_name}</a>
        <nav className="hidden gap-8 text-sm md:flex">{links.map(([t,h])=><a key={h} href={h} className="hover:text-neutral-500">{t}</a>)}</nav>
        <div className="flex items-center gap-1">{bloques.length>0&&<a href="#ofertas" className="px-3 py-2 text-sm font-medium text-red-700">Ofertas</a>}<button onClick={()=>setCartOpen(true)} className="px-3 py-2 text-sm">Carrito ({Object.values(cart.c).reduce((a,b)=>a+b,0)+Object.keys(cart.pk).length})</button><button className="p-2 md:hidden" aria-label="Menú" onClick={()=>setMenu(!menu)}>{menu?'✕':'☰'}</button></div>
      </div>
      {menu&&<nav className="flex flex-col border-t border-neutral-200 md:hidden">{links.map(([t,h])=><a key={h} href={h} onClick={()=>setMenu(false)} className="px-4 py-4">{t}</a>)}</nav>}
    </header>
    {reg&&<RegaloBanner percent={reg.percent} hasta={reg.hasta}/>}
    {bloques.map(({v,items},i)=><section key={v.id} id={i===0?'ofertas':undefined} className="mx-auto max-w-7xl px-4 pt-10"><div className="mb-6 flex flex-wrap items-center justify-between gap-4"><h2 className="font-serif text-3xl font-semibold">{v.name}</h2>{v.ends_at&&<Timer to={v.ends_at}/>}</div><PromoImgs imgs={v.images}/>{Number(v.precio)>0?<Pack v={v} s={s} hay={gruposDe(v).every(g=>ps.filter(p=>p.available&&p.categories.includes(g.nombre)).length>=g.cantidad)} onAdd={()=>{cart.addPack(v.id,gruposDe(v).map(()=>[]));setCartOpen(true)}} onPick={()=>{setAzar(false);setPick(v)}} onAzar={()=>{setAzar(true);setPick(v)}}/>:<div className={grid}>{items.map(p=><Card key={p.id} p={p} s={s} open={setOpen} add={cart.add}/>)}</div>}</section>)}
    <section className="mx-auto grid max-w-7xl items-center gap-8 px-4 py-12 md:grid-cols-2 md:py-20">
      <div>
        {nav&&<p className="mb-3 text-red-700">Felices fiestas</p>}
        <h1 className="font-serif text-5xl font-semibold leading-none md:text-7xl">Descubrí tu próxima fragancia</h1>
        <p className="mt-5 max-w-md text-lg text-neutral-600">Explorá nuestro catálogo y consultá por WhatsApp el perfume que más te guste.</p>
        <div className="mt-8 flex flex-wrap gap-3"><a href="#catalogo" className="inline-block bg-black px-8 py-4 text-white transition hover:bg-neutral-600">Ver catálogo</a>{bloques.length>0&&<a href="#ofertas" className="inline-block border border-black px-8 py-4 transition hover:bg-neutral-100">Ver ofertas</a>}</div>
      </div>
      <div className="aspect-[4/3] overflow-hidden bg-neutral-100">{heroImg&&<img src={heroImg} alt="" className="h-full w-full object-cover"/>}</div>
    </section>
    {nav&&<Countdown/>}
    
    {(desc.length>0||proximos.length>0)&&<section id="descuentos" className="mx-auto max-w-7xl px-4 py-12"><h2 className="mb-6 font-serif text-3xl font-semibold">Descuentos</h2>
      {desc.map(({v,items})=><div key={v.id} className="mb-10"><div className="mb-4 flex flex-wrap items-center justify-between gap-4"><h3 className="font-serif text-2xl">{v.name}</h3>{v.ends_at&&<Timer to={v.ends_at}/>}</div><PromoImgs imgs={v.images}/><div className={grid}>{items.map(p=><Card key={p.id} p={p} s={s} open={setOpen} add={cart.add}/>)}</div></div>)}
      {proximos.map(({v,items})=><div key={v.id} className="mb-10"><div className="mb-4 flex flex-wrap items-center justify-between gap-4"><h3 className="font-serif text-2xl">{v.name} <span className="text-base text-neutral-500">(próximamente)</span></h3><Timer to={v.starts_at as string} label="Empieza en"/></div><PromoImgs imgs={v.images}/><div className={grid}>{items.map(p=><Proximo key={p.id} p={p} v={v} open={setOpen}/>)}</div></div>)}</section>}
    {feat.length>0&&<section id="destacados" className="mx-auto max-w-7xl px-4 py-12"><h2 className="mb-6 font-serif text-3xl font-semibold">Productos destacados</h2><div className={grid}>{feat.map(p=><Card key={p.id} p={p} s={s} open={setOpen} add={cart.add}/>)}</div></section>}
    {news.length>0&&<section id="novedades" className="mx-auto max-w-7xl px-4 py-12"><h2 className="mb-6 font-serif text-3xl font-semibold">Novedades</h2><div className={grid}>{news.map(p=><Card key={p.id} p={p} s={s} open={setOpen} add={cart.add}/>)}</div></section>}
    <section id="catalogo" className="mx-auto max-w-7xl px-4 py-12">
      <h2 className="mb-6 font-serif text-3xl font-semibold">Catálogo</h2>
      <div className="mb-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <input className={sel} placeholder="Buscar por nombre o marca" value={q} onChange={e=>setQ(e.target.value)}/>
        <select className={sel} value={cat} onChange={e=>setCat(e.target.value)}><option value="">Todas las categorías</option>{CATS.map(c=><option key={c}>{c}</option>)}</select>
        <select className={sel} value={brand} onChange={e=>setBrand(e.target.value)}><option value="">Todas las marcas</option>{brands.map(b=><option key={b}>{b}</option>)}</select>
        <select className={sel} value={sort} onChange={e=>setSort(e.target.value)}><option value="">Ordenar por precio</option><option value="asc">Menor a mayor</option><option value="desc">Mayor a menor</option></select>
      </div>
      {list.length?<div className={grid}>{list.map(p=><Card key={p.id} p={p} s={s} open={setOpen} add={cart.add}/>)}</div>:<p className="py-16 text-center text-neutral-500">{ps.length?'No encontramos perfumes con esos filtros.':'Pronto vamos a cargar nuestros perfumes.'}</p>}
    </section>
    <OpinionesPublic/>
    <footer id="contacto" className="mt-12 bg-black px-4 py-12 text-white"><div className="mx-auto grid max-w-7xl gap-6 md:grid-cols-3">
      <div><p className="font-serif text-2xl">{s.store_name}</p></div>
      <div className="space-y-1 text-sm text-neutral-300">{s.hours&&<p>Horarios: {s.hours}</p>}{s.address&&<p>{s.address}</p>}{s.phone&&<p>Tel: {s.phone}</p>}</div>
      <div className="space-y-1 text-sm">{ig&&<a className="block underline" href={`https://instagram.com/${ig}`} target="_blank" rel="noreferrer">Instagram @{ig}</a>}{s.whatsapp&&<a className="block underline" href={wa(s,'Hola, quiero hacer una consulta.')} target="_blank" rel="noreferrer">WhatsApp</a>}</div>
    </div></footer>
    {s.whatsapp&&<a href={wa(s,'Hola, quiero hacer una consulta.')} target="_blank" rel="noreferrer" className="fixed bottom-4 right-4 z-30 rounded-full bg-black px-5 py-3 text-sm text-white shadow-lg">WhatsApp</a>}
  </div>;
}

export default function App(){
  const[h,setH]=useState(location.hash);
  useEffect(()=>{const f=()=>setH(location.hash);addEventListener('hashchange',f);return()=>removeEventListener('hashchange',f)},[]);
  return h.startsWith('#/admin')?<Admin/>:<Shop/>;
}
