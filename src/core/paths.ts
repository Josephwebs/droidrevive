import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
export const projectRoot = path.resolve(here, "../..");
export const dataDir = process.env.DROIDREVIVE_DATA_DIR ? path.resolve(process.env.DROIDREVIVE_DATA_DIR) : path.join(projectRoot, "data");
