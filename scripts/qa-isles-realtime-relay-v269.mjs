/** Local transport harness for the unchanged Phoenix/Supabase wire protocol.
 * It only relays presence and broadcast messages. Gameplay and cosmetic validation
 * are performed by the real browser clients, never by successful-state stubs. */
import {createHash} from 'node:crypto';
import {decodeFramesV1} from './serve-isles-room-v1.mjs';

const GUID='258EAFA5-E914-47DA-95CA-C5AB0DC85B11';
function encode(opcode,payload){
  const body=Buffer.isBuffer(payload)?payload:Buffer.from(payload);
  const header=body.length<126?Buffer.from([0x80|opcode,body.length]):Buffer.from([0x80|opcode,126,body.length>>8,body.length&255]);
  return Buffer.concat([header,body]);
}
export function attachIslesRealtimeRelayV269(server,{dropPresentation}={}){
  const clients=new Set(),messages=[];let pendingClock=null;
  const send=(client,message)=>{if(!client.socket.destroyed)client.socket.write(encode(1,JSON.stringify(message)));};
  const members=topic=>[...clients].filter(client=>client.topic===topic&&client.meta);
  const presence=topic=>Object.fromEntries(members(topic).map(client=>[client.id,{metas:[client.meta]}]));
  const drop=client=>{
    if(!clients.delete(client))return;
    if(client.meta)for(const peer of members(client.topic))send(peer,{topic:client.topic,event:'presence_diff',payload:{joins:{},leaves:{[client.id]:{metas:[client.meta]}}}});
  };
  server.on('upgrade',(request,socket,head)=>{
    const local=['127.0.0.1','::1','::ffff:127.0.0.1'];
    const key=request.headers['sec-websocket-key'],origin=request.headers.origin;
    if(request.url!=='/realtime/v1/websocket'||!local.includes(socket.remoteAddress)||typeof key!=='string'||origin!==`http://127.0.0.1:${server.address().port}`){socket.end('HTTP/1.1 403 Forbidden\r\nConnection: close\r\n\r\n');return;}
    socket.write('HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: '+createHash('sha1').update(key+GUID).digest('base64')+'\r\n\r\n');
    const client={socket,buffer:Buffer.alloc(0),id:null,topic:null,meta:null};clients.add(client);
    const receive=chunk=>{
      client.buffer=Buffer.concat([client.buffer,chunk]);
      if(client.buffer.length>65536){socket.destroy();return;}
      const {frames,rest,error}=decodeFramesV1(client.buffer);client.buffer=rest;
      if(error){socket.destroy();return;}
      for(const frame of frames){
        if(frame.opcode===8){socket.end(encode(8,frame.payload));drop(client);return;}
        if(frame.opcode===9){socket.write(encode(10,frame.payload));continue;}
        if(frame.opcode!==1)continue;
        let value;try{value=JSON.parse(frame.payload.toString('utf8'));}catch{continue;}
        if(value.event==='phx_join'){
          client.id=value.payload?.config?.presence?.key;client.topic=value.topic;
          send(client,{topic:client.topic,event:'phx_reply',ref:value.ref,payload:{status:'ok',response:{}}});
        }else if(value.event==='presence'&&value.payload?.event==='track'&&client.id){
          client.meta={...value.payload.payload,phx_ref:client.id};
          send(client,{topic:client.topic,event:'presence_state',payload:presence(client.topic)});
          for(const peer of members(client.topic))if(peer!==client)send(peer,{topic:client.topic,event:'presence_diff',payload:{joins:{[client.id]:{metas:[client.meta]}},leaves:{}}});
        }else if(value.event==='broadcast'&&client.meta&&value.topic===client.topic){
          messages.push({from:client.id,event:value.payload?.event,bytes:frame.payload.length,payload:value.payload?.payload});
          // Loss is confined to this local test relay. Never alter, delay or
          // replay any live packet (replayClock is explicit) and keep presence, biomask and voice traffic live.
          if(value.payload?.event==='presentation'&&dropPresentation?.(client.id))continue;
          for(const peer of members(client.topic))if(peer!==client)send(peer,{topic:client.topic,event:'broadcast',payload:value.payload});
          // A deferred replay follows the live clock it was queued behind on the same ordered
          // sockets, so no newer regular clock can supersede it in the receiver's batch.
          if(value.payload?.event==='clock'&&pendingClock?.from===client.id){const replay=pendingClock;pendingClock=null;replay.deliver();}
        }else if(value.event==='heartbeat')send(client,{topic:'phoenix',event:'phx_reply',ref:value.ref,payload:{status:'ok',response:{}}});
      }
    };
    socket.on('data',receive);socket.on('error',()=>drop(client));socket.on('close',()=>drop(client));if(head.length)receive(head);
  });
  return {messages,peers:()=>clients.size,
  /** Sends the sender's earliest real clock packet to its peers again. With afterNextLive,
   * it is sent right after the sender's next live clock is forwarded, never before. */
  replayClock(from,{afterNextLive=false}={}){
    const sender=[...clients].find(client=>client.id===from),packet=messages.find(message=>message.from===from&&message.event==='clock');
    if(!sender||!packet||pendingClock)return null;
    const result={from,seconds:packet.payload.seconds,afterNextLive,deliveredAt:null};
    const deliver=()=>{for(const peer of members(sender.topic))if(peer!==sender)send(peer,{topic:sender.topic,event:'broadcast',payload:{type:'broadcast',event:'clock',payload:packet.payload}});result.deliveredAt=new Date().toISOString();};
    if(afterNextLive)pendingClock={from,deliver};else deliver();
    return result;
  },close(){pendingClock=null;for(const client of clients){client.socket.destroy();drop(client);}}};
}
