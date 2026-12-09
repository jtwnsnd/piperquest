// Will the game fit on the Retro Arcade?
// Builds for the console's chip (MakeCode's "hw---stm32f401" setting) and reports
// how much room is left, plus the biggest things in this project.
// usage (from the project folder):  node tools/check_size.js
// The first run downloads the console package with `pxt install`; pxt.json is put back as it was.
const path = require("path");
const fs = require("fs");
const proj = process.cwd();
const HW = "stm32f401";
process.env.PXT_COMPILE_SWITCHES = "size";
const cli = require(path.join(proj, "node_modules", "pxt-core", "built", "pxt.js"));
const targetDir = path.join(proj, "node_modules", "pxt-arcade");

const F = pxtc.assembler.File.prototype;
const orig = F.getSource;
F.getSource = function (clean, numStmts, usableEnd) {
    const src = orig.call(this, clean, numStmts, 0);
    if (usableEnd) {
        const total = ((this.buf ? this.location() : 0) + this.baseOffset) & 0xffffff;
        const spare = usableEnd - total;
        console.log(spare >= 0
            ? `FITS on the Retro Arcade with ${spare} bytes (${(spare / 1024).toFixed(1)} KB) to spare`
            : `TOO BIG for the Retro Arcade by ${-spare} bytes (${(-spare / 1024).toFixed(1)} KB)`);
        const stats = this.getCodeSizeStats ? this.getCodeSizeStats() : "";
        const ours = [];
        const lines = stats.split("\n");
        const asm = src.split("\n");
        // Data first used during start-up is credited to main.ts(1,1) even when a
        // MakeCode library (like its fonts) owns it: look at the code that loads it.
        const loadedBy = (label) => {
            const at = asm.findIndex(l => l.trimEnd().endsWith("; " + label) && !l.startsWith(";"));
            for (let j = at; j > 0 && j > at - 40; j--) {
                const c = /^; (\S+?\.ts)\(\d+,/.exec(asm[j]);
                if (c) return c[1];
            }
            return "main.ts";
        };
        lines.forEach((l, i) => {
            const m = /^;\s+(\d+) (.*?) \[/.exec(l);
            if (!m) return;
            const user = lines[i + 1] || "";
            if (m[2].startsWith("_") && /by main\.ts\(1,1\)/.test(user) && !/^(main|images\.g|tilemap\.g)\.ts$/.test(loadedBy(m[2])))
                return;
            if (/^(main|images\.g|tilemap\.g)\.ts/.test(m[2]) || /by (main|images\.g|tilemap\.g)\.ts/.test(user))
                ours.push([+m[1], m[2].startsWith("_") ? m[2] + " (data" + (user.match(/by (\S+)/) || ["", ""])[1].replace(/^/, " for ") + ")" : m[2]]);
        });
        ours.sort((a, b) => b[0] - a[0]);
        console.log("Biggest things in this project:");
        ours.slice(0, 12).forEach(([s, d]) => console.log(`  ${String(s).padStart(6)}  ${d}`));
        fs.writeFileSync(path.join(proj, "built", "sizes.txt"), stats);
    }
    return src;
};

(async () => {
    if (!fs.existsSync(path.join(proj, "pxt_modules", "hw---" + HW))) {
        const saved = fs.readFileSync(path.join(proj, "pxt.json"), "utf8");
        try {
            await cli.mainCli(targetDir, ["install", "--hw", HW]);
        } finally {
            fs.writeFileSync(path.join(proj, "pxt.json"), saved);
        }
    }
    await cli.mainCli(targetDir, ["build", "--hw", HW]);
})();
