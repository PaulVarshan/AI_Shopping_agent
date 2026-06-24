import { searchProducts } from "./src/lib/services/kaprukaService";

async function run() {
  const products = await searchProducts("chocolate", null);
  console.log("Is Array?", Array.isArray(products));
  console.log("Length:", products?.length);
  console.log("First item:", JSON.stringify(products?.[0], null, 2));
}
run();
