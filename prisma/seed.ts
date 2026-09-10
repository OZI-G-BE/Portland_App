import { PrismaClient} from '@/app/generated/prisma/client';
import { PrismaPg } from '@prisma/adapter-pg';
import Papa from 'papaparse';
import fs from 'node:fs';
import 'dotenv/config';
// import {  } from '@prisma/client';

const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL })
});

type CsvProductItem = {
  Manufacturer: string;
  code: string;
  'Item Description': string;
  Price: number | null;
  'Current Stock': number | null;
  'New Stock': number | null;
  Total: number | null;
  Image_URL: string;
  category: string;
};

function parseCsvFile(filePath: string): Promise<CsvProductItem[]> {
  return new Promise((resolve, reject) => {
    const filestream = fs.createReadStream(filePath, 'utf8');

    Papa.parse<CsvProductItem>(filestream, {
      header: true,
      skipEmptyLines: true,
      dynamicTyping: true,
      complete: (results) => {
        resolve(results.data); // Resolves the promise with the array
      },
      error: (error) => {
        reject(error); // Catches file system errors
      }
    });
  });
}


async function main() {
  try {
    // Add your seed data here
console.log('Seeding database...');


const csvFilePath = 'prisma\\csv\\Inventory for Portland Bathrooms (Current) - ALCA PLAST.csv';
const productItemsData = await parseCsvFile(csvFilePath);

for (const item of productItemsData) {

    await prisma.product.create({
    data: {
      code:item.code,
      item_description: item['Item Description'],
      price: item.Price,
      current_stock: item['Current Stock'],
      Image_URL: item.Image_URL,
      total: item.Total,
      new_stock: item['New Stock'],

      // 1. Handle Manufacturer (Creates "Jaquar" since the table is empty)
      manufacturer: {
        connectOrCreate: {
          where: { name: item.Manufacturer },
          create: { name: item.Manufacturer }
        }
      },
      // 2. Handle Category (Connects directly to your pre-existing category)
      category: {
        connect: { name: item.category } 
      }
    }
  })
}
}
 catch (e) {
    console.error(e);
    process.exit(1);
  } finally {
    await prisma.$disconnect();
  }

}
main();
