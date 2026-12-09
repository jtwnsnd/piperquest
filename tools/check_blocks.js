// Runs `pxt build`, but also feeds the compile options to MakeCode's
// TypeScript -> Blocks decompiler and reports anything that would be grey.
// usage (from the project folder, after 'pxt target arcade'):  node tools/check_blocks.js
const path = require("path");
const fs = require("fs");
const proj = process.cwd();
const targetdir = path.join(proj, "node_modules", "pxt-arcade");
const cli = require(path.join(proj, "node_modules", "pxt-core", "built", "pxt.js"));

const origCompile = pxtc.compile;
pxtc.compile = function (opts) {
    const res = origCompile.apply(this, arguments);
    try {
        const o = Object.assign({}, opts, { ast: true });
        const dec = pxtc.decompile(pxtc.getTSProgram(o), o, "main.ts");
        const xml = dec.outfiles && dec.outfiles["main.blocks"];
        if (!dec.success || !xml) {
            console.log("DECOMPILE FAILED", JSON.stringify(dec.diagnostics, null, 2));
        } else {
            fs.writeFileSync(path.join(proj, "built", "main.decompiled.blocks"), xml);
            const grey = (xml.match(/typescript_statement|typescript_expression/g) || []).length;
            console.log("DECOMPILE OK; grey (JavaScript-only) blocks:", grey);
            const re = /<block type="typescript_(statement|expression)"[\s\S]*?<\/block>/g;
            let m;
            while ((m = re.exec(xml))) console.log("---\n" + m[0].slice(0, 600));
        }
    } catch (e) {
        console.log("DECOMPILE ERROR", e && e.stack || e);
    }
    return res;
};
cli.mainCli(targetdir, ["build"]);
