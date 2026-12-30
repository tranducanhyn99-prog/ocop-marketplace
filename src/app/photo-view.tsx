'use client';
import Image from 'next/image';
import { useEffect, useState } from 'react';

export function PhotoView({remote,local,alt,width,height,className}:{
  remote?:string; local:string; alt:string; width:number; height:number; className?:string;
}) {
  const [failed,setFailed] = useState<string>();
  const [loaded,setLoaded] = useState<string>();
  const useCloud = remote && failed!==remote;
  useEffect(()=>{
    if (!remote || loaded===remote || failed===remote) return;
    const timer=setTimeout(()=>setFailed(remote),4000);
    return ()=>clearTimeout(timer);
  },[remote,loaded,failed]);
  return <Image unoptimized src={useCloud ? remote : local} alt={alt} width={width} height={height}
    className={className} onLoad={()=>setLoaded(remote)} onError={()=>setFailed(remote)} />;
}
