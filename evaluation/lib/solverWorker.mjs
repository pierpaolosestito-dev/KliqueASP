import { parentPort } from "node:worker_threads";
import { createClingoWasmRunner } from "../../tests/helpers/clingoWasm.mjs";

const runner = await createClingoWasmRunner();
parentPort.postMessage({ type: "ready" });
parentPort.on("message", async ({ id, program, options, modelLimit }) => {
  try {
    const result = await runner.run(program, options, modelLimit);
    parentPort.postMessage({ type: "result", id, result });
  } catch (error) {
    parentPort.postMessage({ type: "result", id, result: { Result: "ERROR", Error: String(error?.stack ?? error) } });
  }
});
