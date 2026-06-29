async function simulate() {
  try {
    console.log("--- Request 1: No Budget ---");
    let data = {
      message: "outfits for a business meeting",
      messages: [
        { role: "user", content: "outfits for a business meeting" }
      ]
    };
    
    let res = await fetch("http://localhost:3000/api/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data)
    });
    
    let text = await res.text();
    let parsed = JSON.parse(text);
    console.log("Response 1 Message:", parsed.message);
    console.log("Response 1 Products:", parsed.products.length);

    console.log("\\n--- Request 2: With Budget ---");
    data = {
      message: "Hi i have to attend a business meeting i need outfits for that for under 6000",
      messages: [
        { role: "user", content: "outfits for a business meeting" },
        { role: "assistant", content: parsed.message },
        { role: "user", content: "Hi i have to attend a business meeting i need outfits for that for under 6000" }
      ]
    };
    
    res = await fetch("http://localhost:3000/api/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data)
    });
    
    text = await res.text();
    parsed = JSON.parse(text);
    console.log("Response 2 Message:", parsed.message);
    console.log("Response 2 Products:", parsed.products.length);

  } catch(e) {
    console.error(e);
  }
}
simulate();
