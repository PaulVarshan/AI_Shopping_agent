async function test() {
  try {
    let data = {
      message: "outfits for a business meeting",
      messages: [
        { role: "user", content: "outfits for a business meeting" }
      ]
    };
    
    let res = await fetch("http://localhost:3000/api/chat", {
      method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(data)
    });
    
    let parsed = JSON.parse(await res.text());
    console.log("Message:", parsed.message);
    console.log("Total Groups:", parsed.productGroups?.length);
    parsed.productGroups?.forEach((g: any) => {
      console.log(`Group: ${g.title}, Products: ${g.products.length}`);
    });
  } catch(e) {
    console.error(e);
  }
}
test();
