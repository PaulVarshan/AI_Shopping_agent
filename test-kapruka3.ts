import { searchProducts } from "./src/lib/services/kaprukaService";

async function run() {
  const products = await searchProducts("basket balls");
  console.log("All products:");
  products.forEach(p => console.log(p.name));
}

run();
