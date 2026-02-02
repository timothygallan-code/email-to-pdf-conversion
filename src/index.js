#!/usr/bin/env node

const fs = require("fs");
const path = require("path");
const { convertMsgToPdf } = require("./convert");

async function main() {
  const args = process.argv.slice(2);

  if (args.length === 0 || args.includes("--help") || args.includes("-h")) {
    console.log(`Usage: msg2pdf <input> [output-dir]

  <input>       Path to a .msg file or a directory containing .msg files
  [output-dir]  Output directory for PDFs (default: same as input)

Examples:
  msg2pdf email.msg
  msg2pdf ./emails ./pdfs
  msg2pdf email.msg ./output`);
    process.exit(0);
  }

  const input = path.resolve(args[0]);
  const outputDir = args[1] ? path.resolve(args[1]) : null;

  if (!fs.existsSync(input)) {
    console.error(`Error: "${input}" does not exist.`);
    process.exit(1);
  }

  const stat = fs.statSync(input);
  let msgFiles;

  if (stat.isDirectory()) {
    msgFiles = fs
      .readdirSync(input)
      .filter((f) => f.toLowerCase().endsWith(".msg"))
      .map((f) => path.join(input, f));

    if (msgFiles.length === 0) {
      console.error(`No .msg files found in "${input}".`);
      process.exit(1);
    }
  } else {
    msgFiles = [input];
  }

  const outDir = outputDir || (stat.isDirectory() ? input : path.dirname(input));
  if (!fs.existsSync(outDir)) {
    fs.mkdirSync(outDir, { recursive: true });
  }

  console.log(`Converting ${msgFiles.length} file(s)...\n`);

  let success = 0;
  let failed = 0;

  for (const msgFile of msgFiles) {
    const baseName = path.basename(msgFile, ".msg") + ".pdf";
    const pdfPath = path.join(outDir, baseName);
    try {
      await convertMsgToPdf(msgFile, pdfPath);
      console.log(`  ✓ ${path.basename(msgFile)} → ${baseName}`);
      success++;
    } catch (err) {
      console.error(`  ✗ ${path.basename(msgFile)}: ${err.message}`);
      failed++;
    }
  }

  console.log(`\nDone. ${success} converted, ${failed} failed.`);
  process.exit(failed > 0 ? 1 : 0);
}

main();
