import { PrismaClient, Prisma } from '@/app/generated/prisma/client';
import { PrismaPg } from '@prisma/adapter-pg';
import PG from 'pg';


const connectionString = `${process.env.DATABASE_URL}`;
const pool = new PG.Pool({ connectionString });
const adapter = new PrismaPg(pool);
const prisma = new PrismaClient({ adapter });



// const client = prisma as Record<string, any>;
// 1. Define your Enum (if not already defined in schema.prisma)

// export enum TableEnum {
//   JAQUAR = "jaquar",
// }

// // 2. Map the Enum values to the EXACT Prisma model names (usually lowercase/camelCase)
// const tableModelMap = {
//   [TableEnum.JAQUAR]: "JaquarItems"
// } as const;

// // 3. Extract the valid keys of your Prisma client to satisfy TypeScript

// type PrismaModels =  TableEnum.JAQUAR

// type for strong typing Uncapitalize<Prisma.ModelName>

export async function fetchTableData(modelName: Prisma.ModelName) {
  // Get the string name of the table (e.g., "user")
//   const modelName = tableModelMap[tableEnum] as PrismaModels;
const client = prisma as any
  // Access the model dynamically using bracket notation

  
  const modelDelegate = client[modelName];

  if (!modelDelegate) {
    throw new Error(`Table model ${modelName} does not exist on Prisma client.`);
  }

  // Execute the query safely
  // Note: TypeScript requires casting to 'any' here because it cannot predict 
  // the exact return shape of an arbitrary table at compile time.
  
  const data = await (modelDelegate as any).findMany();
  
  return data
}


export async function fetchItemById(modelName: Prisma.ModelName, id: number) {
  // Get the string name of the table (e.g., "user")
//   const modelName = tableModelMap[tableEnum] as PrismaModels;
const client = prisma as any
  // Access the model dynamically using bracket notation

  
  const modelDelegate = client[modelName];

  if (!modelDelegate) {
    throw new Error(`Table model ${modelName} does not exist on Prisma client.`);
  }

  // Execute the query safely
  // Note: TypeScript requires casting to 'any' here because it cannot predict 
  // the exact return shape of an arbitrary table at compile time.
  
  const data = await (modelDelegate as any).findUnique({
    where: { id: id }
  });
  
  return data
}