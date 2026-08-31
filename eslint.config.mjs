import { dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { config } from "@repo/eslint-config/react-internal";

const __dirname = dirname(fileURLToPath(import.meta.url));

/** @type {import("eslint").Linter.Config[]} */
export default [...config, { languageOptions: { parserOptions: { tsconfigRootDir: __dirname } } }];
