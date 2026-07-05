import { searchProducts } from "./src/lib/services/kaprukaService";

async function run() {
  const products = await searchProducts("sports gifts", null);
  console.log("Length:", products?.length);
}
run();
