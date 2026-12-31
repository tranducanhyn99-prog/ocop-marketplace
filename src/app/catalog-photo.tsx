import { samplePhotos } from '../server/sample-photos';
import { cloudUrl, uploaded } from '../server/product-images';
import { PhotoView } from './photo-view';

export async function CatalogPhoto({photo,id,shop=false,draft=false,...props}:{
  photo:string; id:string; shop?:boolean; draft?:boolean; alt:string; width:number; height:number; className?:string;
}) {
  const local = uploaded.test(photo)
    ? (shop ? '/api/shop-cover?id=' : '/api/product-photo?id=')+encodeURIComponent(id)+'&key='+photo+(draft?'&draft=1':'')
    : '/market/'+(Object.hasOwn(samplePhotos, photo) ? photo : 'hills')+'.webp';
  return <PhotoView {...props} local={local} remote={draft ? undefined : await cloudUrl(photo)} />;
}
