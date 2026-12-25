import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { join, relative } from "node:path";
import { fileURLToPath } from "node:url";
import postcss from "postcss";
import ts from "typescript";

const root = fileURLToPath(new URL("../", import.meta.url));
const draft = /\bdraft-controls\b/;
const gradient = /(?:linear|radial|conic)-gradient\s*\(/i;
const uuid = /\b[\da-f]{8}-(?:[\da-f]{4}-){3}[\da-f]{12}\b/i;
const iconSource =
  /icon|lucide|phosphor|fontawesome|fortawesome|feather|tabler|react-feather|\.svg$/i;
const buttonSelector =
  /(?:^|[\s>+~,(])button\b|\.(?:[\w-]+-)?(?:button|btn|text-action)\b|\[(?:type|role)\s*=\s*["']?(?:button|submit|reset)\b/i;

const stylesheet = /\.(?:css|scss|less)$/i;
function inspect(file, source, buttonClasses) {
  const errors = [];
  const report = (line, rule) => errors.push({ file, line, rule });
  function declaration(key, value, line) {
    if (key.startsWith("--")) report(line, "design-token");
    if (/^(?:-\w+-)?box-shadow$|^(?:Webkit|Moz)?boxShadow$/i.test(key))
      report(line, "box-shadow");
    if (gradient.test(value)) report(line, "gradient");
  }
  if (stylesheet.test(file)) {
    const css = postcss.parse(source, { from: file });
    css.walkRules((rule) => {
      const targetsButton = rule.selectors.some((selector) => {
        const target = selector.split(/[\s>+~]+/).at(-1);
        return [...target.matchAll(/\.([\w-]+)/g)].some(([, name]) =>
          buttonClasses.has(name),
        );
      });
      if (targetsButton || buttonSelector.test(rule.selector))
        report(rule.source.start.line, "button-style");
      if (draft.test(rule.selector))
        report(rule.source.start.line, "draft-controls");
    });
    css.walkDecls((d) => declaration(d.prop, d.value, d.source.start.line));
    css.walkAtRules((at) => {
      if (at.name === "theme" || at.name === "property")
        report(at.source.start.line, "design-token");
      if (at.name === "apply") checkClasses(at.params, at.source.start.line);
    });
    return errors;
  }
  function checkClasses(classes, line) {
    if (draft.test(classes)) report(line, "draft-controls");
    if (/(?:^|[\s:])!?shadow(?:-|\s|$)/.test(classes))
      report(line, "box-shadow");
    if (
      gradient.test(classes) ||
      /\bbg-(?:gradient|linear|radial|conic)-/.test(classes)
    )
      report(line, "gradient");
  }
  const tree = ts.createSourceFile(
    file,
    source,
    ts.ScriptTarget.Latest,
    true,
    /\.(?:tsx|jsx|js)$/.test(file) ? ts.ScriptKind.TSX : ts.ScriptKind.TS,
  );
  const lineOf = (n) =>
    tree.getLineAndCharacterOfPosition(n.getStart(tree)).line + 1;
  const attr = (el, key) =>
    el.attributes.properties.find(
      (p) => ts.isJsxAttribute(p) && p.name.getText() === key,
    )?.initializer;
  function checkImport(spec, bindings, node) {
    if (
      !spec ||
      !ts.isStringLiteralLike(spec) ||
      /^(?:@hugeicons\/|@grandline\/ui(?:\/|$))/.test(spec.text)
    )
      return;
    if (iconSource.test(spec.text) || /\b\w*Icon[s]?\b/.test(bindings))
      report(lineOf(node), "icon-import");
  }
  function visit(node, row = false, card = false) {
    const line = lineOf(node);
    if (ts.isFunctionDeclaration(node) || ts.isVariableDeclaration(node)) {
      const name = node.name?.getText() ?? "";
      card ||= /Card$/.test(name);
      row ||= /(?:Staff|Queue|Record|Ride|Provider).*Row$/.test(name);
    }
    if (ts.isImportDeclaration(node) || ts.isExportDeclaration(node))
      checkImport(
        node.moduleSpecifier,
        (node.importClause ?? node.exportClause)?.getText() ?? "",
        node,
      );
    if (
      ts.isCallExpression(node) &&
      ["require", "import"].includes(node.expression.getText())
    )
      checkImport(node.arguments[0], "", node);
    if (ts.isPropertyAssignment(node))
      declaration(
        node.name.getText().replace(/['"]/g, ""),
        node.initializer.getText(),
        line,
      );
    if (
      ts.isStringLiteralLike(node) &&
      !ts.isJsxAttribute(node.parent) &&
      draft.test(node.text)
    )
      report(line, "draft-controls");
    if (
      ts.isJsxElement(node) &&
      node.openingElement.tagName.getText() === "style"
    ) {
      for (const child of node.children) {
        if (
          ts.isJsxExpression(child) &&
          child.expression &&
          ts.isStringLiteralLike(child.expression)
        ) {
          for (const hit of inspect(
            file + ".css",
            child.expression.text,
            buttonClasses,
          ))
            report(lineOf(child) + hit.line - 1, hit.rule);
        }
      }
    }
    if (ts.isJsxElement(node) || ts.isJsxSelfClosingElement(node)) {
      const el = ts.isJsxElement(node) ? node.openingElement : node;
      const tag = el.tagName.getText();
      const className = attr(el, "className");
      const classes = className?.getText() ?? "";
      checkClasses(classes.replace(/[\x60"'{}]/g, " "), line);
      const button =
        /button$/i.test(tag) ||
        /\b(?:button|btn|text-action)\b/.test(classes) ||
        attr(el, "role")?.getText().includes("button");
      if (button && className && ts.isStringLiteral(className)) {
        for (const name of className.text.split(/\s+/)) buttonClasses.add(name);
      }
      if (
        button &&
        (attr(el, "style") ||
          /\b(?:bg-|text-|rounded|border-|p[xy]?-|h-|w-|font-)/.test(
            classes.replaceAll("text-action", ""),
          ))
      )
        report(line, "button-style");
      card ||= /card|^article$/i.test(tag) || /card/.test(classes);
      if (
        card &&
        (button ||
          /^(?:a|Link)$/.test(tag) ||
          attr(el, "actionLabel") ||
          attr(el, "buttonLabel"))
      ) {
        const text = ts.isJsxElement(node)
          ? node.children.map((c) => c.getText()).join(" ")
          : "";
        for (const value of [
          text,
          ...[
            "aria-label",
            "title",
            "label",
            "children",
            "actionLabel",
            "buttonLabel",
          ].map((k) => attr(el, k)?.getText() ?? ""),
        ]) {
          const label = value
            .replace(/<[^>]*>|[{}"'\x60]/g, " ")
            .replace(/\s+/g, " ")
            .trim();
          if (/^(?:view (?:provider|details)|explore)\b/i.test(label)) {
            report(line, "card-action");
            break;
          }
        }
      }
      row ||=
        /RecordRow|StaffRow|QueueRow/.test(tag) ||
        /staff-row|record-row|queue-row/.test(classes) ||
        (/staff/i.test(file) &&
          (/^(?:li|tr)$|Row$/.test(tag) || /\brow\b/.test(classes)));
    }
    // Only rendered children and display props count. Keys, route params and handlers may carry IDs.
    if (
      ts.isJsxAttribute(node) &&
      row &&
      !/^(?:title|meta|label|children|description|subtitle|status|aria-label|valueText|secondary)$/.test(
        node.name.getText(),
      )
    )
      row = false;
    if (
      row &&
      (((ts.isJsxText(node) || ts.isStringLiteralLike(node)) &&
        uuid.test(node.text)) ||
        (ts.isJsxExpression(node) &&
          node.expression &&
          /(?:\b(?:id|uuid)|\w+(?:Id|Uuid|ID)|\[['"](?:id|uuid)['"]\])(?=\W|$)/.test(
            node.expression.getText(),
          )))
    )
      report(line, "staff-uuid");
    ts.forEachChild(node, (child) => visit(child, row, card));
  }
  visit(tree, false, /card/i.test(file));
  return errors;
}

// Collect static button classes before checking local stylesheets for overrides.
function scan(files) {
  const buttonClasses = new Set();
  files.sort(
    ([a], [b]) => Number(stylesheet.test(a)) - Number(stylesheet.test(b)),
  );
  return files.flatMap(([file, source]) =>
    inspect(file, source, buttonClasses),
  );
}

if (process.argv.includes("--self-test")) {
  const cases = JSON.parse(
    readFileSync(join(root, "scripts/design-policy.fixtures.json"), "utf8"),
  );
  for (const [rule, file, source, ...related] of cases) {
    const hits = scan([[file, source], ...related]).map((e) => e.rule);
    if (rule)
      assert(hits.includes(rule), "Expected " + rule + " for " + source);
    else assert.deepEqual(hits, [], source);
  }
  console.log("Design policy fixtures passed:", cases.length);
} else {
  const files = [];
  for (const dir of ["src", "public"]) {
    for (const entry of readdirSync(join(root, dir), {
      recursive: true,
      withFileTypes: true,
    })) {
      if (
        !entry.isFile() ||
        !/\.(?:[cm]?[jt]sx?|css|less|scss)$/.test(entry.name) ||
        entry.name === "routeTree.gen.ts"
      )
        continue;
      const file = join(entry.parentPath, entry.name);
      files.push([relative(root, file), readFileSync(file, "utf8")]);
    }
  }
  const errors = scan(files);
  for (const e of errors) console.error(e.file + ":" + e.line + "  " + e.rule);
  if (errors.length) process.exitCode = 1;
  else console.log("Design policy passed");
}
