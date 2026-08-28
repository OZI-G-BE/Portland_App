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
  id: number;
  Manufacturer: string;
  Collection: string;
  Code: string;
  Item_Description: string;
  Price: number;
  Current_Stock: number;
  New_Stock: number;
  Total: number;
}

function parseCsvFile(filePath: string): Promise<Product_items[]> {
  return new Promise((resolve, reject) => {
    const filestream = fs.createReadStream(filePath, 'utf8');

    Papa.parse<Product_items>(filestream, {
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

    // Example with JaquarItems:
    // const item = await prisma.jaquarItems.create({
    //   data: {
    //     // Add your JaquarItems fields here
    //   },
    // });

const csvFilePath = 'prisma\\csv\\Inventory for Portland Bathrooms - JAQUAR.csv';
const productItemsData = await parseCsvFile(csvFilePath);

for (const item of productItemsData) {

    await prisma.jaquar_Items.create({
      data: { 
        code: item.Code, 
        collection: item.Collection, 
        item_description: item.Item_Description, 
        price: item.Price, 
        current_stock: item.Current_Stock, 
        manufacturer: item.Manufacturer,
        new_stock: item.New_Stock,
        total: item.Total
      }
    });



    console.log('Database seeded successfully');
  }} catch (e) {
    console.error(e);
    process.exit(1);
  } finally {
    await prisma.$disconnect();
  }

}
main();
