import path from "node:path";
import {
  startDisposableTestDatabase,
  stopDisposableTestDatabase,
} from "./lifecycle";

const stateFile = path.resolve(process.cwd(), ".tmp/vitest-test-db-state.json");

export default async function globalSetup() {
  startDisposableTestDatabase(stateFile);

  return async () => {
    stopDisposableTestDatabase(stateFile);
  };
}
