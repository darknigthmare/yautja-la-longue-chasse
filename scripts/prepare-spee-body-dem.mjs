/** Repack the unmodified NASA PDS3 signed words for the offline SPEE bundle.
 * Pass a directory containing the four original files, or omit it to fetch
 * the two labels and grids. Source revisions are pinned by SHA-256. */
import {createHash} from 'node:crypto';
import {readFile,writeFile} from 'node:fs/promises';
import {basename,join} from 'node:path';
import assert from 'node:assert/strict';

const products=[
  {id:'moon',instrument:'LRO / LOLA',version:'V3.0',littleEndian:true,scale:.5,
    url:'https://imbrium.mit.edu/DATA/LOLA_GDR/CYLINDRICAL/IMG/LDEM_4.IMG',
    label:'LRO-L-LOLA-4-GDR-V1.0',sha256:'972d66d7f330abca62abc21aae270661516c00dd1a881ec102b94df9563656b5',
    metadata:'b5a197b4d417e3b5e0e84f8fe15f9a1d2203b8eb5d7213236c0ffbc86e940cc6'},
  {id:'mars',instrument:'MGS / MOLA',version:'2.0',littleEndian:false,scale:1,
    url:'https://pds-geosciences.wustl.edu/mgs/mgs-m-mola-5-megdr-l3-v1/mgsl_300x/meg004/megt90n000cb.img',
    label:'MGS-M-MOLA-5-MEGDR-L3-V1.0',sha256:'25f16fb7aaf857898dcf98bc4f841341a24f8b9f7e98453ca083bc45d897ca2c',
    metadata:'5a3fe60256afa1c35fea5d551fe0ab0a9198fb2bcd2c2e161d078aa69627ebac'},
];

async function load(url,sha256){
  const folder=process.argv[2];
  const bytes=folder?await readFile(join(folder,basename(url))):await fetch(url).then(response=>{
    if(!response.ok)throw Error(response.status+' · '+url);
    return response.arrayBuffer().then(buffer=>Buffer.from(buffer));
  });
  assert.equal(createHash('sha256').update(bytes).digest('hex'),sha256,url);
  return bytes;
}
for(const source of products){
  const {url,metadata,sha256,instrument,id}=source;
  const label=await load(url.replace(/IMG$/,'LBL').replace(/img$/,'lbl'),metadata);
  assert.ok(label.includes(source.label));
  const image=await load(url,sha256);
  assert.equal(image.length,1440*720*2);
  const output={...source,credit:'NASA GSFC · David E. Smith · '+instrument+' · PDS '+source.label,
    width:1440,height:720,int16:image.toString('base64')};
  await writeFile(new URL('../app/game/spee/data/'+id+'DEM.json',import.meta.url),JSON.stringify(output)+'\n');
  console.log(output.credit,image.length);
}
