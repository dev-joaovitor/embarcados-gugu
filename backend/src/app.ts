import dotenv from "dotenv";
import { createApp } from "./createApp.js";
import { initProductsIndex } from "./services/search.js";

dotenv.config();

const app = createApp();
const port = process.env.PORT || 3001;

async function startServer() {
  try {
    await initProductsIndex();
  } catch (error) {
    console.warn("Elasticsearch initialization pending or skipped in dev", error);
  }

  app.listen(port, () => {
    console.log(`Backend listening on port ${port}`);
  });
}

startServer();
