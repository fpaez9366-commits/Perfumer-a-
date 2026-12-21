/// <reference types="vite/client" />
import {createClient} from '@supabase/supabase-js';
import {useEffect,useState} from 'react';
export const sb=createClient(import.meta.env.VITE_SUPABASE_URL,import.meta.env.VITE_SUPABASE_ANON_KEY);
export const CATS=['Perfumes para hombre','Perfumes para mujer','Perfumes unisex','Perfumes árabes','Perfumes importados','Nuevos ingresos','Tubitos','Frascos','Ofertas'];
export type Product={id:string;name:string;brand:string;price:number;offer_price:number|null;regalo?:number;description:string;categories:string[];images:string[];available:boolean;featured:boolean};
export type Settings={store_name:string;whatsapp:string;instagram:string;phone:string;address:string;hours:string};
export const money=(n:number)=>new Intl.NumberFormat('es-AR',{style:'currency',currency:'ARS',maximumFractionDigits:0}).format(n);
export const wa=(s:Settings,msg:string)=>`https://wa.me/${s.whatsapp.replace(/\D/g,'')}?text=${encodeURIComponent(msg)}`;
export async function loadAll(){
  const[p,s,r]=await Promise.all([sb.from('products').select('*').order('created_at',{ascending:false}),sb.from('settings').select('*').eq('id',1).single(),sb.from('promos').select('*').order('created_at',{ascending:false})]);
  if(p.error||s.error)throw new Error('load');
  const promos=(r.error?[]:r.data) as Promo[];
  const vig=promos.filter(promoVigente);
  const products=(p.data as Product[]).map(x=>{const o=vig.map(v=>Number(v.prices?.[x.id])).filter(n=>n>0&&n<x.price);return{...x,offer_price:o.length?Math.min(...o):null}});
  const prox=promos.filter(proxima);
  return{products,settings:s.data as Settings,promos,vig,prox};
}

export function useCart(){
  const[c,setC]=useState<Record<string,number>>(()=>{try{return JSON.parse(localStorage.getItem('cart')||'{}')}catch{return{}}});
  useEffect(()=>{try{localStorage.setItem('cart',JSON.stringify(c))}catch{}},[c]);
  const add=(id:string)=>{track('carrito',id);setC(x=>({...x,[id]:(x[id]||0)+1}))};
  const setQty=(id:string,n:number)=>setC(x=>{const y={...x};if(n>0)y[id]=n;else delete y[id];return y});
  const[pk,setPk]=useState<Record<string,{promo:string;ids:string[];g?:string[][]}>>(()=>{try{return JSON.parse(localStorage.getItem('packs')||'{}')}catch{return{}}});
  useEffect(()=>{try{localStorage.setItem('packs',JSON.stringify(pk))}catch{}},[pk]);
  const addPack=(promo:string,g:string[][])=>{track('carrito',promo);setPk(x=>({...x,[crypto.randomUUID()]:{promo,ids:g.flat(),g}}))};
  const rmPack=(k:string)=>setPk(x=>{const y={...x};delete y[k];return y});
  return{c,add,setQty,clear:()=>{setC({});setPk({})},pk,addPack,rmPack};
}
export const enOferta=(p:Product)=>p.offer_price!=null&&p.offer_price>0&&p.offer_price<p.price;
export const precio=(p:Product)=>enOferta(p)?(p.offer_price as number):p.price;
export type Promo={id:string;name:string;prices:Record<string,number>;tipo?:string;starts_at?:string|null;images?:string[];precio?:number|null;cantidad?:number|null;grupos?:Grupo[]|null;orig?:number;ends_at:string|null;active:boolean;product_ids:string[]};
export const promoVigente=(x:Promo)=>x.active&&(!x.starts_at||new Date(x.starts_at).getTime()<=Date.now())&&(!x.ends_at||new Date(x.ends_at).getTime()>Date.now());
export const proxima=(x:Promo)=>x.active&&!!x.starts_at&&new Date(x.starts_at).getTime()>Date.now()&&(!x.ends_at||new Date(x.ends_at).getTime()>Date.now());
export type Regalo={percent:number;hasta:string};
export const conRegalo=(ps:Product[],g:Regalo|null)=>g?ps.map(p=>{const o=Math.ceil(p.price*(100-g.percent)/100);return o<precio(p)?{...p,offer_price:o,regalo:g.percent}:p}):ps;
export const deviceId=()=>{try{let v=localStorage.getItem('dev');if(!v){v=crypto.randomUUID();localStorage.setItem('dev',v)}return v}catch{return crypto.randomUUID()}};
export async function track(tipo:string,ref?:string){try{const{data}=await sb.auth.getSession();if(data.session)return;await sb.from('eventos').insert({tipo,ref:ref??null,device:deviceId()})}catch{}}
export const packsConRegalo=(l:Promo[],g:Regalo|null)=>g?l.map(v=>Number(v.precio)>0?{...v,orig:Number(v.precio),precio:Math.ceil(Number(v.precio)*(100-g.percent)/100)}:v):l;
export type Grupo={nombre:string;cantidad:number;ids:string[];azar?:boolean};
export const esMisterio=(v:Promo)=>!!v.grupos&&v.grupos.length>0&&v.grupos.every(g=>g.azar);
export const gruposDe=(v:Promo):Grupo[]=>v.grupos&&v.grupos.length?v.grupos:[{nombre:'Perfumes',cantidad:Number(v.cantidad)||0,ids:v.product_ids}];
