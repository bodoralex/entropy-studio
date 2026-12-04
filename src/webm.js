/* Silent VP8 WebM. Frames use the animation timeline, independent of rendering speed. */
(() => {
  'use strict';
  const config=(width,height,fps)=>({codec:'vp8',width,height,framerate:fps,
    bitrate:Math.round(width*height*fps*.32),latencyMode:'quality'});
  async function supported(width,height,fps) {
    if (typeof VideoEncoder==='undefined' || typeof VideoFrame==='undefined') return false;
    try {return (await VideoEncoder.isConfigSupported(config(width,height,fps))).supported;}
    catch {return false;}
  }
  function unsigned(n,length=Math.max(1,Math.ceil(Math.log2(n+1)/8))) {
    const bytes=new Uint8Array(length);
    for(let i=length-1;i>=0;i--) {bytes[i]=n%256;n=Math.floor(n/256);}
    return bytes;
  }
  function element(id,...parts) {
    const body=new Blob(parts);
    let width=1;
    while(body.size>=2**(7*width)-1) width++;
    const length=unsigned(body.size,width);
    length[0]|=1<<(8-width);
    return new Blob([unsigned(id),length,body]);
  }
  const integer=(id,n)=>element(id,unsigned(n));
  const string=(id,value)=>element(id,new TextEncoder().encode(value));
  function float(id,n) {
    const bytes=new Uint8Array(8);
    new DataView(bytes.buffer).setFloat64(0,n);
    return element(id,bytes);
  }
  function mux(width,height,fps,chunks) {
    const header=element(0x1a45dfa3,integer(0x4286,1),integer(0x42f7,1),integer(0x42f2,4),
      integer(0x42f3,8),string(0x4282,'webm'),integer(0x4287,2),integer(0x4285,2));
    // One segment tick is one microsecond. Start a new cluster before a signed
    // 16-bit SimpleBlock offset overflows. Set the duration even for the final frame.
    const info=element(0x1549a966,integer(0x2ad7b1,1000),float(0x4489,chunks.length*1e6/fps),
      string(0x4d80,'Entropy Studio'),string(0x5741,'Entropy Studio'));
    const track=element(0x1654ae6b,element(0xae,integer(0xd7,1),integer(0x73c5,1),integer(0x83,1),
      integer(0x23e383,Math.round(1e9/fps)),string(0x86,'V_VP8'),
      element(0xe0,integer(0xb0,width),integer(0xba,height))));
    const clusters=[];
    let base=-Infinity,blocks=[];
    for(const chunk of chunks) {
      if(chunk.timestamp-base>32767 || chunk.key) {
        if(blocks.length) clusters.push(element(0x1f43b675,...blocks));
        base=chunk.timestamp;
        blocks=[integer(0xe7,base)];
      }
      const offset=chunk.timestamp-base;
      blocks.push(element(0xa3,Uint8Array.of(0x81,offset>>8,offset&255,chunk.key?0x80:0),chunk.bytes));
    }
    clusters.push(element(0x1f43b675,...blocks));
    return new Blob([header,element(0x18538067,info,track,...clusters)],{type:'video/webm'});
  }
  async function encode(canvas,fps,frames,draw,signal,progress) {
    const chunks=[];
    let fault=null,size=0;
    const encoder=new VideoEncoder({error:error=>{fault=error;},output:chunk=>{
      if(fault || signal.aborted) return;
      size+=chunk.byteLength;
      if(size>192*1024*1024) {fault=new Error('WebM exceeded the 192 MiB limit.');return;}
      const bytes=new Uint8Array(chunk.byteLength);
      chunk.copyTo(bytes);
      chunks.push({bytes,key:chunk.type==='key',timestamp:chunk.timestamp});
    }});
    const timestamp=index=>Math.round(index*1e6/fps);
    try {
      encoder.configure(config(canvas.width,canvas.height,fps));
      let lastYield=performance.now();
      for(const [index,frame] of frames.entries()) {
        signal.throwIfAborted();
        if(fault) throw fault;
        draw(frame.position);
        const start=timestamp(index);
        const image=new VideoFrame(canvas,{timestamp:start,duration:timestamp(index+1)-start});
        try {encoder.encode(image,{keyFrame:index%(2*fps)===0});}
        finally {image.close();}
        if(encoder.encodeQueueSize>=6) await encoder.flush();
        if(performance.now()-lastYield>=32 || index===0) {
          progress(index+1,frames.length);
          await new Promise(resolve=>setTimeout(resolve,0));
          lastYield=performance.now();
        }
      }
      await encoder.flush();
      signal.throwIfAborted();
      if(fault) throw fault;
      if(chunks.length!==frames.length || chunks.some((chunk,i)=>chunk.timestamp!==timestamp(i)))
        throw new Error('The video encoder returned frames with unexpected timing or count.');
      return mux(canvas.width,canvas.height,fps,chunks);
    } finally {if(encoder.state!=='closed') encoder.close();}
  }
  globalThis.StudioWebM={supported,encode};
})();
