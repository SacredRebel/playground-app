import {useEffect,useState} from 'react';import {backend} from '@/lib/playground/client';import {mergeCommunities} from '@/data/communities';
export type NodeStatus='verified'|'concept'|'proposal'|'demo';
export interface Node {id:string;name:string;lat:number;lng:number;url?:string;node_type?:string;description?:string;status:NodeStatus;region:string;source_url?:string;mission?:string;parent?:string;stage?:string;worldsUrl?:string;officialUrl?:string}
export const regionPins:Record<string,[number,number]>={'africa':[0,20],'asia':[35,100],'europe':[50,15],'north-america':[40,-110],'south-america':[-15,-60],'oceania':[-25,140]};
const basePreview:Node[]=[{id:'quests',name:'Demo community',lat:50,lng:15,status:'demo',region:'global',node_type:'community',description:'Illustrative demo card, not a live community.',url:'/missions'}];
export const previewNodes:Node[]=mergeCommunities(basePreview);
export function useNodeCatalog(enabled=true){const [nodes,setNodes]=useState<Node[]>(backend?mergeCommunities([]):previewNodes),[status,setStatus]=useState<'loading'|'preview'|'published'|'unavailable'>(backend?'loading':'preview');useEffect(()=>{if(!backend||!enabled)return;let active=true;backend.rpc('public_nodes').then(({data,error})=>{if(!active)return;if(error||!Array.isArray(data)){setNodes(previewNodes);setStatus('unavailable')}else{setNodes(mergeCommunities(data as Node[]));setStatus('published')}});return()=>{active=false}},[enabled]);return {nodes,status}}
export default function useNodes(enabled=true){return useNodeCatalog(enabled).nodes}
