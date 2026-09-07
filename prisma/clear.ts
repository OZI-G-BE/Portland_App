import { PrismaClient} from '@/app/generated/prisma/client';
import { PrismaPg } from '@prisma/adapter-pg';

import 'dotenv/config';

const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL })
});

async function main() {
  console.log('🧹 Starting database cleanup...');

  // Deletes all records from the jaquarItems table
  const result = await prisma.jaquar_Items.delete({
    where:{
            id:70
        }
  });
// await prisma.$executeRawUnsafe(`ALTER SEQUENCE "JaquarItems_id_seq" RESTART WITH 1;`);

  // console.log(`✅ Table cleared! Deleted ${result.count} entries.`);
}

main()
  .catch((e) => {
    console.error('❌ Error during cleanup:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });