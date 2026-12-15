// Generates docs/: the package's public API as markdown, extracted from the source's JSDoc, so an
// agent can read what a part of the library offers without reading the source. Shipped with the
// package (node_modules/b-ui-tiful/docs).
//
//   node scripts/docs.mjs          write docs/
//   node scripts/docs.mjs --check  exit 1 if docs/ is out of date (prepublishOnly runs this)
//
// What goes in: every file the barrels (index.ts, note.ts, react-router.ts) export. Per file, each exported
// function, component or constant with its JSDoc and signature, and every type or interface
// (exported or not, since component props usually aren't) in full, member docs included.
// Internal helpers (non-exported functions) stay out. Output is a pure function of the source:
// no timestamps, so regenerating unchanged source changes nothing.

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import ts from "typescript";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const OUT = path.join(ROOT, "docs");
const INTRO = path.join(ROOT, "scripts", "docs-intro.md");
const CHECK = process.argv.includes("--check");
const BARRELS = [
    { file: "index.ts", entry: "b-ui-tiful" },
    { file: "note.ts", entry: "b-ui-tiful/note" },
    { file: "react-router.ts", entry: "b-ui-tiful/react-router" },
];

// ─── Which files are public ─────────────────────────────────────────────────────

function barrelFiles() {
    const files = [];
    for (const { file, entry } of BARRELS) {
        const text = fs.readFileSync(path.join(ROOT, file), "utf8");
        for (const [, spec] of text.matchAll(/export \* from ['"](\.\/[^'"]+)['"]/g)) {
            const base = path.join(ROOT, spec);
            const found = [".tsx", ".ts"].map((ext) => base + ext).find((f) => fs.existsSync(f));
            if (!found) throw new Error(`${file}: can't find ${spec}`);
            files.push({ file: found, entry });
        }
    }
    return files;
}

// ─── Extraction ─────────────────────────────────────────────────────────────────

function cleanJSDoc(raw) {
    return raw
        .replace(/^\/\*\*/, "")
        .replace(/\*\/$/, "")
        .split("\n")
        .map((line) => line.replace(/^\s*\* ?/, "").trimEnd())
        .join("\n")
        .trim();
}

/** The JSDoc block right before a node, if any. */
function leadingJSDoc(sf, node) {
    const ranges = ts.getLeadingCommentRanges(sf.text, node.pos) ?? [];
    const doc = ranges.filter((r) => sf.text.startsWith("/**", r.pos)).at(-1);
    return doc ? cleanJSDoc(sf.text.slice(doc.pos, doc.end)) : "";
}

const isExported = (node) => !!node.modifiers?.some((m) => m.kind === ts.SyntaxKind.ExportKeyword);

/** A declaration's code as shown in the docs: a signature for functions, the whole thing for types. */
function signature(sf, node) {
    const start = node.getStart(sf);
    if (ts.isFunctionDeclaration(node) && node.body) {
        return sf.text.slice(start, node.body.getStart(sf)).trim();
    }
    if (ts.isVariableStatement(node)) {
        const decl = node.declarationList.declarations[0];
        const init = decl?.initializer;
        if (init && (ts.isArrowFunction(init) || ts.isFunctionExpression(init)) && init.body) {
            return sf.text.slice(start, init.body.getStart(sf)).trim().replace(/\s*=>$/, " => …");
        }
        const text = node.getText(sf);
        const lines = text.split("\n");
        return lines.length <= 12 ? text : `${lines[0]} … `;
    }
    return node.getText(sf);
}

function declaredNames(node) {
    if (ts.isVariableStatement(node)) return node.declarationList.declarations.map((d) => d.name.getText());
    return node.name ? [node.name.getText()] : [];
}

function extract(file) {
    // LF regardless of how the file was checked out, so the output is the same on every machine
    const source = fs.readFileSync(file, "utf8").replace(/\r\n/g, "\n");
    const sf = ts.createSourceFile(file, source, ts.ScriptTarget.Latest, true);
    const entries = [];
    const exported = [];
    // Names exported by a trailing `export { a, b }` list count as exported declarations too
    const listed = new Set(sf.statements
        .filter((s) => ts.isExportDeclaration(s) && !s.moduleSpecifier && s.exportClause && ts.isNamedExports(s.exportClause))
        .flatMap((s) => s.exportClause.elements.map((e) => (e.propertyName ?? e.name).getText(sf))));
    for (const node of sf.statements) {
        const isType = ts.isTypeAliasDeclaration(node) || ts.isInterfaceDeclaration(node);
        const isValue = ts.isFunctionDeclaration(node) || ts.isVariableStatement(node) || ts.isClassDeclaration(node);
        if (!isType && !isValue) continue;
        const exportedNode = isExported(node) || declaredNames(node).some((name) => listed.has(name));
        // Props and other types document the API even when not exported; internal functions don't
        if (!exportedNode && !isType) continue;
        if (exportedNode) exported.push(...declaredNames(node));
        const doc = leadingJSDoc(sf, node);
        entries.push(["```ts", signature(sf, node), "```", doc].filter(Boolean).join("\n"));
    }
    return { entries, exported };
}

// ─── Output ─────────────────────────────────────────────────────────────────────

function sectionOf(file) {
    const rel = path.relative(ROOT, file).split(path.sep);
    return rel.length > 1 ? rel[0] : "root";
}

function build() {
    const sections = new Map();
    for (const { file, entry } of barrelFiles()) {
        const section = sectionOf(file);
        if (!sections.has(section)) sections.set(section, []);
        const { entries, exported } = extract(file);
        sections.get(section).push({ rel: path.relative(ROOT, file).replaceAll(path.sep, "/"), entry, entries, exported });
    }

    const outputs = new Map();
    const index = [];
    for (const [section, files] of [...sections].sort(([a], [b]) => a.localeCompare(b))) {
        const body = files.map(({ rel, entry, entries }) => {
            const from = entry === "b-ui-tiful" ? "" : ` (import from \`${entry}\`)`;
            return [`## ${rel}${from}`, entries.length ? entries.join("\n\n") : "_No declarations._"].join("\n\n");
        });
        outputs.set(`${section}.md`, [`# ${section}`, "Generated from the source's JSDoc by `scripts/docs.mjs`. Don't edit by hand.", ...body].join("\n\n") + "\n");
        index.push(`- [${section}.md](${section}.md): ${files.flatMap((f) => f.exported).join(", ")}`);
    }

    const intro = fs.readFileSync(INTRO, "utf8").replace(/\r\n/g, "\n").trim();
    outputs.set("README.md", [intro, "## Index", "One file per source folder. Read only the ones the task needs.", index.join("\n")].join("\n\n") + "\n");
    return outputs;
}

function run() {
    const outputs = build();
    const existing = fs.existsSync(OUT) ? fs.readdirSync(OUT).filter((f) => f.endsWith(".md")) : [];
    const stale = existing.filter((f) => !outputs.has(f));
    const changed = [...outputs].filter(([name, text]) => {
        const target = path.join(OUT, name);
        return !fs.existsSync(target) || fs.readFileSync(target, "utf8").replace(/\r\n/g, "\n") !== text;
    }).map(([name]) => name);

    if (CHECK) {
        if (changed.length || stale.length) {
            console.error(`docs/ is out of date (${[...changed, ...stale].join(", ")}). Run \`pnpm run docs\`.`);
            process.exit(1);
        }
        console.log("docs/ is up to date.");
        return;
    }

    fs.mkdirSync(OUT, { recursive: true });
    for (const name of stale) fs.rmSync(path.join(OUT, name));
    for (const name of changed) fs.writeFileSync(path.join(OUT, name), outputs.get(name), "utf8");
    console.log(changed.length || stale.length
        ? `docs/: ${[...changed.map((n) => `updated ${n}`), ...stale.map((n) => `removed ${n}`)].join(", ")}`
        : "docs/: unchanged");
}

run();
