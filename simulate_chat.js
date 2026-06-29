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
      method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(data)
    });
    let parsed1 = JSON.parse(await res.text());

    console.log("\\n--- Request 2: With Budget 4000 ---");
    data = {
      message: "under 4000",
      messages: [
        { role: "user", content: "outfits for a business meeting" },
        { role: "assistant", content: parsed1.message },
        { role: "user", content: "under 4000" }
      ]
    };
    res = await fetch("http://localhost:3000/api/chat", {
      method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(data)
    });
    let parsed2 = JSON.parse(await res.text());

    console.log("\\n--- Request 3: Change Budget to 400 ---");
    data = {
      message: "When i say under 400 . meaning the budget is changing dont recommend for the old budget",
      messages: [
        { role: "user", content: "outfits for a business meeting" },
        { role: "assistant", content: parsed1.message },
        { role: "user", content: "under 4000" },
        { role: "assistant", content: parsed2.message },
        { role: "user", content: "When i say under 400 . meaning the budget is changing dont recommend for the old budget" }
      ]
    };
    res = await fetch("http://localhost:3000/api/debug", { // Use /api/debug to get the whole state!
      method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(data)
    });
    let debugRes = await res.text();
    console.log(debugRes);
  } catch(e) {
    console.error(e);
  }
}
simulate();
