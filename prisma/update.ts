import { PrismaClient} from '@/app/generated/prisma/client';
import { PrismaPg } from '@prisma/adapter-pg';
import Papa from 'papaparse';
import fs from 'node:fs';
import 'dotenv/config';
import { validateInventoryImportRow } from '@/lib/inventory';
// import {  } from '@prisma/client';

const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL })
});

type Product_items = {
  id: number|undefined;
  manufacturer: string|undefined;
  collection: string|undefined;
  code: string|undefined;
  item_description: string|undefined;
  price: number|undefined;
  current_stock: number|undefined;
  new_stock: number|undefined;
  total: number|undefined;
  Image_URL: string|undefined;
  category: string|undefined;
}

function parseCsvFile(filePath: string): Promise<Product_items[]> {
  return new Promise((resolve, reject) => {
    const filestream = fs.createReadStream(filePath, 'utf8');

    Papa.parse<Product_items>(filestream, {
      header: true,
      skipEmptyLines: true,
      dynamicTyping: true,
       transformHeader: function(header) {
    return header.trim(); // Removes accidental spaces
  },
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
    console.log('updating database...');


const csvFilePath = 'prisma\\csv\\Inventory for Portland Bathrooms (Current) - ALCA PLAST.csv';
const productItemsData = await parseCsvFile(csvFilePath);

for (const [index, item] of productItemsData.entries()) {

  if (!item.code) {
    console.warn('Skipping item with missing or undefined Code');
    continue;
  }

  const validated = validateInventoryImportRow(item, index + 2);

    const category = await prisma.category.findUnique({ where: { name: validated.category } });
    if (!category) {
      console.warn(`Skipping ${validated.code}: category ${validated.category} does not exist`);
      continue;
    }

    const result = await prisma.product.updateMany({
        where:{
            code:validated.code
        },
      data: { 
        categoryId: category.id,
      },
    });

  console.log(`Updated ${result.count} product(s) with code: ${validated.code} to category ${validated.category}`);

    
  }} catch (e) {
    console.error(e);
    process.exit(1);
  } finally {
    await prisma.$disconnect();
  }

}
main();
