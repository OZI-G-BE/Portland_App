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
      dynamicTyping: (field) => field !== 'code',
      transformHeader: (header) => header.trim(),
      complete: (results) => {
        if (results.errors.length > 0) {
          reject(new Error(
            `CSV parsing failed: ${results.errors.map((error) => error.message).join('; ')}`,
          ));
          return;
        }
        resolve(results.data);
      },
      error: reject,
    });

    filestream.on('error', reject);
  });
}

async function main() {

  try {



    // Add your seed data here
    console.log('updating database...');


const csvFilePath = 'prisma\\csv\\complete csvs\\ALCA ITEMS.csv';
const productItemsData = await parseCsvFile(csvFilePath);

for (const item of productItemsData) {
  if (!item.code) {
    console.warn('Skipping item with missing or empty Code');
    continue;
  }

  const result = await prisma.product.updateMany({
    where: { code: item.code },
    data: {
      price: item.price,
      total: item.total,
    },
  });

  if (result.count === 0) {
    console.warn(`No product found with code ${item.code}`);
    continue;
  }

  console.log(`Updated ${result.count} product(s) with code ${item.code} to total ${item.total} and price ${item.price}`);
}


// const products = await prisma.product.findMany({
//       select: {
//         id: true,
//         code: true,
//         price: true,
//       },
// });


    // const updatePromises = products.map((product) => {
    //

    //   return prisma.product.update({
    //     where: { id: product.id },
    //     data: {
    //       Gallery_URLs: { set: product.Image_URL ? [product.Image_URL] : [] }  // Safe initialization: creates the array from scratch
    //     }
    //   })
    // });

  // const result = await Promise.all(updatePromises);

  }
  catch (e) {
    console.error(e);
    process.exitCode = 1;
  } finally {
    await prisma.$disconnect();
  }
}


main();
