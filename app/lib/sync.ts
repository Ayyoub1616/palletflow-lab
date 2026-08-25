import { db } from './db';
import type { EntityType, PendingOperation } from './types';

const tables = { reception:db.receptions, pallet:db.pallets, parcel:db.parcels, location:db.locations, movement:db.movements } as const;

export async function syncNow() {
  if (!navigator.onLine) return { synced:0, conflicts:[] as string[] };
  const pending = await db.operations.orderBy('createdAt').limit(200).toArray();
  if (pending.length) {
    const upload=pending.map((item)=>{const copy:Partial<PendingOperation>={...item};delete copy.attempts;delete copy.lastError;return copy;});
    const response=await fetch('/api/sync',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({operations:upload})});
    if(!response.ok)throw new Error(((await response.json()) as {error?:string}).error||'No se pudo sincronizar.');
    const result=await response.json() as {accepted:number;conflicts:string[]};
    await db.operations.bulkDelete(pending.filter((op)=>!result.conflicts.includes(op.entityId)).map((op)=>op.id));
  }
  const remote=await fetch('/api/sync');
  if(!remote.ok)throw new Error(((await remote.json()) as {error?:string}).error||'No se pudieron traer los cambios.');
  const data=await remote.json() as {entities:Array<{id:string;entityType:EntityType;data:Record<string,unknown>;deletedAt:string|null}>};
  await db.transaction('rw',[db.receptions,db.pallets,db.parcels,db.locations,db.movements],async()=>{
    for(const entity of data.entities){const table=tables[entity.entityType] as typeof db.receptions;if(entity.deletedAt)await table.delete(entity.id);else await table.put(entity.data as never);}
  });
  return { synced:pending.length, conflicts:[] as string[] };
}

export async function markSyncFailure(operations:PendingOperation[],error:string){
  await db.operations.bulkPut(operations.map((op)=>({...op,attempts:op.attempts+1,lastError:error})));
}
