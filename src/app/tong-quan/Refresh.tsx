'use client';
import { useEffect } from 'react';
import { useRouter } from 'next/navigation';

export default function Refresh() {
  const router=useRouter();
  useEffect(()=>{
    const timer=setInterval(()=>router.refresh(),300000);
    return ()=>clearInterval(timer);
  },[router]);
  return null;
}
