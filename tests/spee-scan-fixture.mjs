export function triangle(n=3){
  const header=new TextEncoder().encode([
    'ply','format binary_little_endian 1.0','comment test','element vertex '+n,
    'property float x','property float y','property float z','property uchar red',
    'property uchar green','property uchar blue','element face 1',
    'property list uchar int vertex_indices','end_header','',
  ].join('\r\n'));
  const bytes=new Uint8Array(header.length+15*n+13);
  bytes.set(header);
  const view=new DataView(bytes.buffer);
  for(let i=0;i<3;i++){
    const at=header.length+i*15;
    view.setFloat32(at+4*i,i+1,true);
    view.setUint8(at+12+i,255);
  }
  const start=header.length+15*n;
  view.setUint8(start,3);
  for(let i=0;i<3;i++)view.setUint32(start+1+4*i,i,true);
  return bytes.buffer;
}
