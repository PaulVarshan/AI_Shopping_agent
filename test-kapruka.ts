import { searchProducts } from "./src/lib/services/kaprukaService";

async function run() {
  const products = await searchProducts("fitness tracker");
  console.log(JSON.stringify(products[0], null, 2));
}

run();
