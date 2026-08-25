import { describe,expect,it } from 'vitest';
import { parseBoxBarcode,planPallets } from '../app/lib/barcodes';
import type { Pallet } from '../app/lib/types';

describe('códigos y preparación',()=>{
  it('extrae mocacota y unidades con la regla del sistema original',()=>expect(parseBoxBarcode('84178016200200287')).toMatchObject({mocacota:'841780162002',units:28,valid:true}));
  it('propone los palés suficientes',()=>{const base={createdAt:'',updatedAt:'',deletedAt:null,version:1,receptionId:'r',status:'ubicado',article:'A',mocacota:'A',parcels:1,notes:'',operator:''} as const;const pallets=[{...base,id:'1',code:'P1',number:1,units:60},{...base,id:'2',code:'P2',number:2,units:50}] as Pallet[];const result=planPallets(pallets,[],'A',100);expect(result.lines).toHaveLength(2);expect(result.total).toBe(110);expect(result.missing).toBe(0)});
});
