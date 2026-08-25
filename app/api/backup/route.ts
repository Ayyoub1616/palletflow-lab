import { z } from 'zod';
import { ensureSchema,getD1 } from '../../../db/runtime';

export const dynamic='force-dynamic';
const entity=z.record(z.string(),z.unknown());
const snapshotSchema=z.object({receptions:z.array(entity).max(2000),pallets:z.array(entity).max(10000),parcels:z.array(entity).max(100000),locations:z.array(entity).max(10000),movements:z.array(entity).max(100000)});

export async function POST(request:Request){
  if(Number(request.headers.get('content-length')||0)>10_000_000)return Response.json({error:'La copia supera 10 MB.'},{status:413});
  const parsed=snapshotSchema.safeParse(await request.json());if(!parsed.success)return Response.json({error:'La copia no tiene un formato válido.'},{status:400});
  const operator=(request.headers.get('x-operator-name')||'operario').trim().slice(0,80);const createdAt=new Date().toISOString();
  await ensureSchema();await getD1().prepare('INSERT INTO cloud_backups (id,operator_name,data_json,created_at) VALUES (?,?,?,?)').bind(crypto.randomUUID(),operator,JSON.stringify(parsed.data),createdAt).run();
  return Response.json({ok:true,createdAt});
}

export async function GET(){
  await ensureSchema();const row=await getD1().prepare('SELECT data_json,operator_name,created_at FROM cloud_backups ORDER BY created_at DESC LIMIT 1').first<{data_json:string;operator_name:string;created_at:string}>();
  if(!row)return Response.json({error:'Todavía no hay copias en la nube.'},{status:404});return Response.json({snapshot:JSON.parse(row.data_json),operator:row.operator_name,createdAt:row.created_at});
}
