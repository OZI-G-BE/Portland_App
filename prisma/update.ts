import { PrismaClient} from '@/app/generated/prisma/client';
import { PrismaPg } from '@prisma/adapter-pg';
import Papa from 'papaparse';
import fs from 'node:fs';
import 'dotenv/config';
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

for (const item of productItemsData) {

  if (!item.code) {
    console.warn('Skipping item with missing or undefined Code');
    continue;
  }

    await prisma.alca_Plast_Items.updateMany({
        where:{
            code:item.code
        },
      data: { 
        category: item.category}
    });

console.log(`Updated item with code: ${item.code} new category updated to ${item.category}`);

    
  }} catch (e) {
    console.error(e);
    process.exit(1);
  } finally {
    await prisma.$disconnect();
  }

}
main();
