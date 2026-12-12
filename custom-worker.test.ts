import { expect, test } from "bun:test";

// Cached redirects answer before Next loads; a static import of OpenNext's
// handler would make every cold isolate evaluate it before the first click.
test("custom-worker.ts loads OpenNext's handler only when a request needs Next", async () => {
  const source = await Bun.file(new URL("./custom-worker.ts", import.meta.url)).text();
  const imports = new Bun.Transpiler({ loader: "ts" }).scan(source).imports;
  const handlerImports = imports.filter(({ path }) => path === "./.open-next/worker.js");
  expect(handlerImports.map(({ kind }) => kind)).toEqual(["dynamic-import"]);
});
