import axios from "axios";
import OpenAI from "openai";

// Correct MCP endpoint base
const MCP_SERVER_URL = "http://127.0.0.1:8080/mcp/";
const client = axios.create({
  baseURL: MCP_SERVER_URL,
  headers: {
    "Content-Type": "application/json",
    "Accept": "application/json, text/event-stream",
  },
});

const llm = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

// Helper: Generic MCP call
async function callTool(name: string, args: any) {
  const res = await fetch("http://127.0.0.1:8080/mcp/", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "Accept": "application/json, text/event-stream",
    },
    body: JSON.stringify({
      jsonrpc: "2.0",
      id: Date.now(),
      method: "tools/call",
      params: { name, arguments: args },
    }),
  });

  const reader = res.body!.getReader();
  const decoder = new TextDecoder("utf-8");
  let result;

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    const chunk = decoder.decode(value);
    if (chunk.includes("data:")) {
      const match = chunk.match(/data:\s*(\{.*\})/);
      if (match) {
        const json = JSON.parse(match[1]);
        result = json.result?.structuredContent ?? json.result;
      }
    }
  }

  return result;
}

async function deepSeekSummary(userMessage: { messages: { role: string; content: string }[]; model: string; }) : Promise<any> {
  const response = await fetch(
		"https://router.huggingface.co/v1/chat/completions",
		{
			headers: {
				Authorization: `Bearer ${process.env.DEEPSEEK_API_KEY}`,
				"Content-Type": "application/json",
			},
			method: "POST",
			body: JSON.stringify(userMessage),
		}
	);
	const result = await response.json();
	return result;
}

async function runGoal() {
  try {
    // Step 1: Create payment
    const createPayment = await callTool("create_payment", { amount: 49.99, currency: "USD" });
    console.log("Created transaction:", createPayment);

    // Step 2: Confirm payment
    const confirmPayment = await callTool("confirm_payment", {
      transaction_id: createPayment.transaction_id,
    });
    console.log("Payment result:", confirmPayment.status);

    // Step 3: Generate AI summary

    const summary = await deepSeekSummary({ 
      messages: [
            {
                role: "user",
                content: `A user made a $49.99 payment and the result was ${confirmPayment.status}. Write a concise user-facing message.`,
            },
        ],
        model: "deepseek-ai/DeepSeek-R1:novita",
    }).then((response: any) => {
        console.log(JSON.stringify(response));
    });

    console.log("AI summary:", summary);
  } catch (error) {
    if (axios.isAxiosError(error)) {
      console.error("Axios error:", error.response?.status, error.response?.data || error.message);
    } else {
      console.error("Error:", (error as Error).message);
    }
  }
}

runGoal();


