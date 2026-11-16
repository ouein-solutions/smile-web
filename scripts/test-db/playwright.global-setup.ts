import path from "node:path";
import { startDisposableTestDatabase } from "./lifecycle";

const stateFile = path.resolve(process.cwd(), ".tmp/playwright-test-db-state.json");

async function globalSetup() {
  startDisposableTestDatabase(stateFile);
}

export default globalSetup;
