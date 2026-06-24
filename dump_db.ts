import { CosmosClient } from "@azure/cosmos";
import dotenv from "dotenv";

dotenv.config();

const endpoint = process.env.COSMOS_DB_ENDPOINT;
const key = process.env.COSMOS_DB_KEY;
const databaseId = "LendingApp";
const containerId = "KVStore";

async function dump() {
  const client = new CosmosClient({ endpoint: endpoint!, key: key! });
  const database = client.database(databaseId);
  const container = database.container(containerId);

  const { resources: users } = await container.items.query("SELECT * FROM c WHERE STARTSWITH(c.id, 'user:')").fetchAll();
  console.log("USERS:");
  console.log(JSON.stringify(users.map(u => u.value || u), null, 2));

  const { resources: transactions } = await container.items.query("SELECT * FROM c WHERE c.lenderId != null").fetchAll();
  console.log("TRANSACTIONS:");
  console.log(JSON.stringify(transactions.map(t => t.value || t), null, 2));

  const { resources: messages } = await container.items.query("SELECT * FROM c WHERE c.chatId != null").fetchAll();
  console.log("MESSAGES:");
  console.log(JSON.stringify(messages.map(m => m.value || m), null, 2));
}

dump().catch(console.error);
