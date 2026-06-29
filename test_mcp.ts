import { searchProducts } from "./src/lib/services/kaprukaService";

async function test() {
  try {
    const p = await searchProducts("formal shirt", 6000);
    console.log("Found formal shirt under 6000:", p.length);
  } catch(e) {
    console.error(e);
  }
}
test();
