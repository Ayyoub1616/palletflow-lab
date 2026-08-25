import { beforeEach, describe, expect, it } from 'vitest';
import { db } from '../app/lib/db';
import { createLocation, createReception, extractPallet, locatePallet, scanParcel } from '../app/lib/warehouse';

beforeEach(async()=>{await db.delete();await db.open()});

describe('flujos de almacén',()=>{
  it('crea una recepción con sus palés',async()=>{const reception=await createReception({reference:'TEST-001',expectedPallets:2,notes:''},'Test');expect(await db.pallets.where('receptionId').equals(reception.id).count()).toBe(2);expect(await db.operations.count()).toBe(5)});
  it('impide leer dos veces el mismo bulto',async()=>{const reception=await createReception({reference:'TEST-002',expectedPallets:1,notes:''},'Test');const pallet=await db.pallets.where('receptionId').equals(reception.id).first();await scanParcel({palletId:pallet!.id,code:'BULTO-0001',article:'ART-01',units:12,operator:'Test'});await expect(scanParcel({palletId:pallet!.id,code:'BULTO-0001',article:'ART-01',units:12,operator:'Test'})).rejects.toThrow(/ya está registrado/)});
  it('bloquea una ubicación ocupada',async()=>{const reception=await createReception({reference:'TEST-003',expectedPallets:2,notes:''},'Test');const pallets=await db.pallets.where('receptionId').equals(reception.id).toArray();const location=await createLocation({code:'A-01',zone:'A',aisle:'01',module:'01',level:'01',slot:'01',capacity:1,multiple:false});await locatePallet(pallets[0].id,location.id,'Test');await expect(locatePallet(pallets[1].id,location.id,'Test')).rejects.toThrow(/ocupada/)});
  it('registra una extracción completa y libera el hueco',async()=>{const reception=await createReception({reference:'TEST-004',expectedPallets:1,notes:''},'Test');const pallet=await db.pallets.where('receptionId').equals(reception.id).first();await scanParcel({palletId:pallet!.id,code:'BULTO-0002',article:'ART-01',units:10,operator:'Test'});const location=await createLocation({code:'B-01',zone:'B',aisle:'01',module:'01',level:'01',slot:'01',capacity:1,multiple:false});await locatePallet(pallet!.id,location.id,'Test');await extractPallet(pallet!.id,1,'Pedido','Test');expect((await db.pallets.get(pallet!.id))?.status).toBe('extraido');expect((await db.locations.get(location.id))?.status).toBe('disponible')});
});
