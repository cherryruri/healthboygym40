import {normalizePromotionAction} from './promotion-actions.js?v=gif2';
const prefix='data:image/gif;base64,';
export function serializePromotionAssets(value,coverGif='',id){
 const action=normalizePromotionAction(value),chunks=[];let total=0;
 function split(image){if(!image)return null;if(!image.startsWith(prefix))throw Error('GIF 형식을 확인해 주세요.');total+=image.length;if(total>8*1024*1024)throw Error('대표 GIF와 결과 GIF의 합계를 6MB 이하로 줄여 주세요.');const keys=[];const version=crypto.randomUUID();for(let i=0;i<image.length;i+=700000){const key='homePromotionGif_'+id+'_'+version+'_'+keys.length;keys.push(key);chunks.push({key,data:image.slice(i,i+700000)});}return {keys};}
 const metadata={...action};if(action.image?.startsWith(prefix)){metadata.gif=split(action.image);metadata.image='';}const cover=split(coverGif);if(cover)metadata.coverGif=cover;return {metadata,chunks};
}
export async function resolvePromotionAssets(metadata={},read){
 async function join(manifest){if(!manifest)return '';if(!Array.isArray(manifest.keys)||manifest.keys.length>11||!manifest.keys.length||manifest.keys.some(k=>!/^homePromotionGif_[A-Za-z0-9_-]+$/.test(k)))throw Error('GIF 정보를 확인해 주세요.');const image=(await Promise.all(manifest.keys.map(read))).join('');if(!image.startsWith(prefix)||image.length>7*1024*1024)throw Error('GIF를 불러오지 못했어요.');return image;}
 const [result,coverGif]=await Promise.all([join(metadata.gif),join(metadata.coverGif)]);return {action:normalizePromotionAction({...metadata,...(result?{image:result}:{})}),coverGif};
}
