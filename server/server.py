from fastmcp import FastMCP

import uuid
import random

app = FastMCP(name="payment-mcp")

transactions = {}


@app.tool()
def create_payment(amount: float, currency: str = "USD") -> dict:
    """Create a payment session with unique ID."""
    txn_id = str(uuid.uuid4())
    user_id = str(uuid.uuid4())
    status = "pending"
    transactions[txn_id] = {
        "id": txn_id,
        "amount": amount,
        "currency": currency,
        "status": status,
        "user_id": user_id
    }
    return {"transaction_id": txn_id, "status": status}


@app.tool()
def confirm_payment(transaction_id: str) -> dict:
    """Simulate confirmation with probabilistic approval."""
    if transaction_id not in transactions:
        return {"transaction_id": transaction_id,
                "status": "error", "message": "Invalid transaction_id"}
    success = random.choice([True, True, False])
    status = "approved" if success else "failed"
    transactions[transaction_id]["status"] = status
    return {
        "transaction_id": transaction_id,
        "status": transactions[transaction_id]["status"]
    }


if __name__ == "__main__":
    app.run(transport="streamable-http", port=8080)
