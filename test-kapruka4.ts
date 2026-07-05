import { searchProducts } from "./src/lib/services/kaprukaService";

async function run() {
  const products = await searchProducts("basketball");
  console.log("All products for 'basketball':");
  products.forEach(p => console.log(p.name));
}

run();
