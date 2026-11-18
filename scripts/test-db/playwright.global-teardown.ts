import path from "node:path";
import { stopDisposableTestDatabase } from "./lifecycle";

const stateFile = path.resolve(process.cwd(), ".tmp/playwright-test-db-state.json");

async function globalTeardown() {
  stopDisposableTestDatabase(stateFile);
}

export default globalTeardown;
