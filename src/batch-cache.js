/* Each transaction publishes a complete encoded image and its progress together.
   A resumed export reads one image at a time into a fresh ZIP destination. */
(() => {
  'use strict';
  const database = 'entropy.studio.batches.v1';
  const locks = id => database + ':' + id;
  function open() {
    return new Promise((resolve,reject)=>{
      const req=indexedDB.open(database,1);
      req.onupgradeneeded=()=>{
        req.result.createObjectStore('plans',{keyPath:'id'});
        req.result.createObjectStore('images');
      };
      req.onsuccess=()=>resolve(req.result);
      req.onerror=()=>reject(req.error);
    });
  }
  async function transaction(mode,action) {
    const db=await open();
    try {
      return await new Promise((resolve,reject)=>{
        const tx=db.transaction(['plans','images'],mode);
        let result;
        tx.oncomplete=()=>resolve(result?.result);
        tx.onabort=()=>reject(tx.error || Error('Batch storage was interrupted.'));
        try {result=action(tx.objectStore('plans'),tx.objectStore('images'));}
        catch(error){tx.abort();reject(error);}
      });
    } finally {db.close();}
  }
  const list=()=>transaction('readonly',plans=>plans.getAll());
  const get=id=>transaction('readonly',plans=>plans.get(id));
  const read=(id,i)=>transaction('readonly',(_,images)=>images.get([id,i]));
  const create=plan=>transaction('readwrite',plans=>plans.add(plan));
  function append(plan,image,blob,crc) {
    const i=plan.done;
    const updated={...plan,done:i+1,bytes:plan.bytes+blob.size};
    return transaction('readwrite',(plans,images)=>{
      images.add({file:image.file,blob,crc},[plan.id,i]);
      plans.put(updated);
    }).then(()=>Object.assign(plan,updated));
  }
  function remove(id) {
    return transaction('readwrite',(plans,images)=>{
      images.delete(IDBKeyRange.bound([id,0],[id,1000]));
      plans.delete(id);
    });
  }
  async function exclusive(id,action) {
    if(!navigator.locks) throw Error('Batch recovery needs Web Locks in this browser.');
    return navigator.locks.request(locks(id),{ifAvailable:true},lock=>{
      if(!lock) throw Error('This batch is running in another tab.');
      return action();
    });
  }
  globalThis.StudioBatchCache=Object.freeze({list,get,read,create,append,remove,exclusive});
})();
