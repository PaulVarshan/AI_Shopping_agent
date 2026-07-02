fetch("http://localhost:3000/api/chat", {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({ 
    message: "laptop",
    messages: [
      { role: "user", content: "I want a laptop" },
      { role: "assistant", content: "What is your budget?" },
      { role: "user", content: "15000" }
    ]
  })
}).then(async r => {
  console.log("Status:", r.status);
  const data = await r.json();
  console.log("Message:", data.message.substring(0, 50));
  console.log("Products Length:", data.products?.length);
}).catch(console.error);
