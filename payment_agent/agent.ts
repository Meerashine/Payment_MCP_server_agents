import axios from "axios";
import OpenAI from "openai";

const MCP_SERVER_URL = "http://127.0.0.1:8080/mcp";
const client = axios.create({ baseURL: MCP_SERVER_URL });

const llm = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

async function runGoal() {
  // Step 1: Create a payment
  const createRes = await client.post("/create_payment", { amount: 49.99, currency: "USD" });
  const txnId = createRes.data.transaction_id;
  console.log("Created transaction:", txnId);

  // Step 2: Confirm the payment
  const confirmRes = await client.post("/confirm_payment", { transaction_id: txnId });
  console.log("Payment result:", confirmRes.data.status);

  // Step 3: Generate a summary message
  const message = await llm.chat.completions.create({
    model: "gpt-4o-mini",
    messages: [
      { role: "system", content: "You are an AI financial assistant." },
      {
        role: "user",
        content: `A user made a $49.99 payment and the result was ${confirmRes.data.status}. Write a concise user-facing message.`,
      },
    ],
  });

  console.log("AI summary:", message.choices[0].message?.content);
}

runGoal();
