// Robust structural analysis of .py plugins using OrcaSlicer's bundled Python
// and the standard `ast` module. No orca module is needed: we only parse.

import { spawnSync } from "node:child_process";

const ANALYZER = String.raw`
import ast, json, sys

path = sys.argv[1]
try:
    tree = ast.parse(open(path, encoding="utf-8").read(), filename=path)
except SyntaxError as exc:
    print(json.dumps({"error": "SyntaxError: %s" % exc}))
    sys.exit(0)
except Exception as exc:
    print(json.dumps({"error": str(exc)}))
    sys.exit(0)

classes = []
plugin_classes = []
registered = []

for node in ast.walk(tree):
    if isinstance(node, ast.ClassDef):
        bases = []
        for b in node.bases:
            try:
                bases.append(ast.unparse(b))
            except Exception:
                bases.append("")
        capability_base = next((b for b in bases if b.startswith("orca.")), None)
        get_name = None
        for item in node.body:
            if isinstance(item, ast.FunctionDef) and item.name == "get_name":
                for sub in ast.walk(item):
                    if (isinstance(sub, ast.Return) and isinstance(sub.value, ast.Constant)
                            and isinstance(sub.value.value, str)):
                        get_name = sub.value.value
        decorated = False
        for d in node.decorator_list:
            if isinstance(d, ast.Attribute) and d.attr == "plugin":
                decorated = True
            elif isinstance(d, ast.Call) and getattr(d.func, "attr", "") == "plugin":
                decorated = True
        classes.append({"className": node.name, "bases": bases,
                        "capabilityBase": capability_base, "getName": get_name})
        if decorated:
            plugin_classes.append(node.name)
    elif isinstance(node, ast.Call):
        fn = node.func
        fname = getattr(fn, "attr", getattr(fn, "id", ""))
        if fname == "register_capability" and node.args and isinstance(node.args[0], ast.Name):
            registered.append(node.args[0].id)

print(json.dumps({"classes": classes, "pluginClasses": plugin_classes, "registered": registered}))
`;

/**
 * Parse a Python file with the bundled interpreter.
 * Returns { classes, pluginClasses, registered } or { error }.
 * Returns null when no interpreter is available.
 */
export function analyzePythonAst(file, pythonPath) {
  if (!pythonPath) return null;
  const res = spawnSync(pythonPath, ["-c", ANALYZER, file], {
    timeout: 20000,
    windowsHide: true,
    maxBuffer: 4 * 1024 * 1024,
  });
  if (res.error) return { error: res.error.message };
  if (res.status !== 0) {
    const message = (res.stderr || res.stdout || "").toString().trim();
    return { error: message || `python exited with status ${res.status}` };
  }
  try {
    return JSON.parse(res.stdout.toString());
  } catch {
    return { error: "python returned invalid JSON" };
  }
}
