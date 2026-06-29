async function test() {
  const data = {
    message: "formal shirts",
    messages: [
      { role: "user", content: "outfits for a business meeting" },
      { role: "assistant", content: "Here are some formal business outfits for you." },
      { role: "user", content: "formal shirts" }
    ]
  };

  try {
    const res = await fetch("http://localhost:3000/api/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data)
    });

    const text = await res.text();
    console.log("Status:", res.status);
    console.log("Response:", text);
  } catch(e) {
    console.error(e);
  }
}
test();
