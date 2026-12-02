// Offline GDAL XYZ conversion; no network or third-party packages.
import {readFile,writeFile} from 'node:fs/promises';
import {pathToFileURL} from 'node:url';
export function fromXYZ(text,meta){
 if(text.length>2_000_000)throw Error('Crop and resample before conversion');
 if(!meta||meta.units!=='m'||!['source','license','date','horizontalCRS','verticalDatum'].every(k=>typeof meta[k]==='string'&&meta[k].trim()&&meta[k].length<=300)||!/^EPSG:[0-9]{4,6}$/.test(meta.horizontalCRS)||['EPSG:4326','EPSG:3857','EPSG:4979'].includes(meta.horizontalCRS)||!/^\d{4}-\d{2}-\d{2}$/.test(meta.date))throw Error('Explicit projected-meter and provenance metadata required');
 const points=new Map(),xs=new Set(),ys=new Set();for(const line of text.trim().split(/\r?\n/)){
  const fields=line.trim().split(/\s+/);if(fields.length!==3||fields.some(f=>!f))throw Error('Expected X Y Z rows only, no header');
  const [x,y,z]=fields.map(Number);if(![x,y,z].every(Number.isFinite)||z < -12000||z>10000||(meta.noData!==undefined&&z===meta.noData))throw Error('Invalid elevation or NoData; resolve offline');
  const key=x+','+y;if(points.has(key))throw Error('Duplicate coordinate');points.set(key,z);xs.add(x);ys.add(y);
 }
 const east=[...xs].sort((a,b)=>a-b),north=[...ys].sort((a,b)=>a-b);const cols=east.length,rows=north.length,step=east[1]-east[0];
 if(cols<2||rows<2||cols>128||rows>128||step<.1||step>1000||points.size!==rows*cols)throw Error('Grid must be complete, 2–128 rows/cols, 0.1–1000 m spacing');
 for(const axis of [east,north])for(let i=1;i<axis.length;i++)if(Math.abs(axis[i]-axis[i-1]-step)>Math.max(1e-7,step*1e-6))throw Error('Uniform square cells required');
 const heights=[];for(const y of north)for(const x of east){const z=points.get(x+','+y);if(z===undefined)throw Error('Missing cell');heights.push(z)}
 return {schema:'playground-terrain-grid/v1',source:meta.source,license:meta.license,date:meta.date,horizontalCRS:meta.horizontalCRS,verticalDatum:meta.verticalDatum,origin:{easting:east[0],northing:north[0]},step,cols,rows,heights};
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 const [xyz,metadata,output]=process.argv.slice(2);if(!xyz||!metadata||!output)throw Error('Usage: node scripts/terrain-grid-from-xyz.mjs input.xyz metadata.json output.json');
 const grid=fromXYZ(await readFile(xyz,'utf8'),JSON.parse(await readFile(metadata,'utf8')));await writeFile(output,JSON.stringify(grid,null,2)+'\n',{flag:'wx'});
}
