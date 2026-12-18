import {useEffect,useState} from 'react';

const FIN=new Date('2027-01-08T23:59:59-03:00').getTime();
const METAS:[string,string][]=[['la Navidad','2026-12-25T00:00:00-03:00'],['el Año Nuevo','2027-01-01T00:00:00-03:00']];

export function useNavidad(){
  const on=Date.now()<FIN;
  useEffect(()=>{
    document.body.classList.toggle('navidad',on);
    const l=document.querySelector<HTMLLinkElement>('link[rel="icon"]');
    if(on&&l)l.href='/icon-navidad.svg';
    return()=>document.body.classList.remove('navidad');
  },[on]);
  return on;
}

export const GorroP=()=><svg viewBox="0 0 100 100" className="h-10 w-10" aria-hidden="true"><rect x="10" y="32" width="80" height="62" rx="8" fill="#000"/><text x="50" y="84" fontSize="56" textAnchor="middle" fill="#fff" fontFamily="serif">P</text><path d="M12 40C22 8 62 -2 86 16C78 22 78 32 82 40Z" fill="#c1121f"/><rect x="8" y="34" width="84" height="14" rx="7" fill="#fff"/><circle cx="86" cy="15" r="8" fill="#fff"/></svg>;

export function Snow(){
  const f=Array.from({length:26},(_,i)=>({l:(i*37)%100,d:(i*13)%12,s:10+(i*7)%10,t:9+(i*11)%9}));
  return <div className="pointer-events-none fixed inset-0 z-10 overflow-hidden" aria-hidden="true">{f.map((x,i)=><span key={i} className="nieve" style={{left:`${x.l}%`,animationDelay:`-${x.d}s`,animationDuration:`${x.t}s`,fontSize:x.s+8}}>❄</span>)}</div>;
}

export function Countdown(){
  const[now,setNow]=useState(Date.now());
  useEffect(()=>{const t=setInterval(()=>setNow(Date.now()),1000);return()=>clearInterval(t)},[]);
  const m=METAS.find(([,d])=>new Date(d).getTime()>now);
  if(!m)return <section className="bg-black px-4 py-8 text-center font-serif text-2xl text-white">¡Feliz Año Nuevo!</section>;
  const ms=new Date(m[1]).getTime()-now;
  const box=(n:number,l:string)=><div className="w-16 rounded bg-white/15 py-2 text-center"><div className="text-2xl font-semibold">{String(n).padStart(2,'0')}</div><div className="text-xs">{l}</div></div>;
  return <section className="bg-black px-4 py-8 text-center text-white"><p className="font-serif text-2xl">{now>=new Date(METAS[0][1]).getTime()&&'¡Feliz Navidad! '}Faltan para {m[0]}</p><div className="mt-4 flex justify-center gap-3">{box(Math.floor(ms/864e5),'días')}{box(Math.floor(ms/36e5)%24,'horas')}{box(Math.floor(ms/6e4)%60,'min')}{box(Math.floor(ms/1e3)%60,'seg')}</div></section>;
}

export const RegaloBanner=({percent,hasta}:{percent:number;hasta:string})=><div className="bg-green-800 px-4 py-3 text-center text-white">🎁 ¡Feliz Navidad! Sos de las primeras personas en entrar: tenés {percent}% de descuento en todo hasta el {new Date(hasta).toLocaleString('es-AR',{day:'numeric',month:'long',hour:'2-digit',minute:'2-digit'})}.</div>;
