const http = require("http");
const fs = require("fs").promises;
const { Command } = require("commander");
const { XMLBuilder } = require("fast-xml-parser");

// ========== COMMANDER ==========
const program = new Command();

program
  .requiredOption("-i, --input <path>", "Input JSON file")
  .requiredOption("-h, --host <host>", "Server host")
  .requiredOption("-p, --port <port>", "Server port")
  .parse(process.argv);

const options = program.opts();

// ========== READ DATA ==========
async function readData() {
  try {
    const content = await fs.readFile(options.input, "utf-8");
    return JSON.parse(content);
  } catch (err) {
    console.error("Cannot find input file");
    process.exit(1);
  }
}

// ========== SERVER ==========
const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, `http://${options.host}:${options.port}`);

  const showMFO = url.searchParams.get("mfo") === "true";
  const showNormal = url.searchParams.get("normal") === "true";

  const data = await readData();

  // Фільтрація працюючих банків (COD_STATE = 1)
  let filtered = data;
  if (showNormal) {
    filtered = filtered.filter((b) => b.COD_STATE === 1);
  }

  // Формуємо XML структуру
  const xmlArray = filtered.map((bank) => {
    const obj = {};

    if (showMFO) obj["mfo_code"] = bank.MFO;

    obj["name"] = bank.SHORTNAME;
    obj["state_code"] = bank.COD_STATE;

    return obj;
  });

  const builder = new XMLBuilder({ ignoreAttributes: false });
  const xml = builder.build({ banks: { bank: xmlArray } });

  res.writeHead(200, { "Content-Type": "application/xml" });
  res.end(xml);
});

// ========== START SERVER ==========
server.listen(options.port, options.host, () => {
  console.log(`Server running at http://${options.host}:${options.port}`);
});