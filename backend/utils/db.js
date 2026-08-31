const fs = require("fs/promises");
const path = require("path");

const dbDir = path.join(__dirname, "..", "db");

const filePath = (name) => path.join(dbDir, `${name}.json`);

async function readJson(name) {
  try {
    const raw = await fs.readFile(filePath(name), "utf8");
    if (!raw.trim()) return [];
    return JSON.parse(raw);
  } catch (err) {
    if (err.code === "ENOENT") return [];
    throw err;
  }
}

async function writeJson(name, data) {
  await fs.writeFile(filePath(name), JSON.stringify(data, null, 2));
  return data;
}

module.exports = {
  readJson,
  writeJson,
};
