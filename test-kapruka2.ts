import { searchProducts } from "./src/lib/services/kaprukaService";

async function run() {
  console.log("Searching for 'basket balls'...");
  const products = await searchProducts("basket balls");
  console.log(`Found ${products.length} products`);
  if (products.length > 0) {
    console.log("First product:", JSON.stringify(products[0], null, 2));
  }
}

run();
