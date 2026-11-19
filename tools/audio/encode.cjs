// node encode.cjs <in.wav> <out.mp3>  — 16-bit mono PCM WAV to 64 kbps MP3 with lamejs.
const fs = require("fs");
// The package's src/ build has an undeclared-global bug under Node; the bundled lame.all.js works.
const vm = require("vm");
const ctx = { console };
vm.createContext(ctx);
vm.runInContext(fs.readFileSync(require.resolve("lamejs/lame.all.js"), "utf8") + "\n;this.__lame = (typeof lamejs === 'function' ? (lamejs(), this.lamejs || lamejs) : lamejs);", ctx);
const lamejs = ctx.__lame.Mp3Encoder ? ctx.__lame : ctx.lamejs;
const [, , inFile, outFile] = process.argv;
const buf = fs.readFileSync(inFile);

// Walk the RIFF chunks to find "fmt " and "data".
let off = 12, rate = 0, channels = 0, bits = 0, data = null;
while (off + 8 <= buf.length) {
  const id = buf.toString("ascii", off, off + 4);
  const size = buf.readUInt32LE(off + 4);
  if (id === "fmt ") { channels = buf.readUInt16LE(off + 10); rate = buf.readUInt32LE(off + 12); bits = buf.readUInt16LE(off + 22); }
  if (id === "data") { data = buf.subarray(off + 8, off + 8 + size); break; }
  off += 8 + size + (size % 2);
}
if (!data || channels !== 1 || bits !== 16) throw new Error(`unexpected WAV: ch=${channels} bits=${bits}`);

const samples = new Int16Array(data.buffer, data.byteOffset, Math.floor(data.length / 2));
const enc = new lamejs.Mp3Encoder(1, rate, 64);
const chunks = [];
for (let i = 0; i < samples.length; i += 1152) {
  const out = enc.encodeBuffer(samples.subarray(i, i + 1152));
  if (out.length) chunks.push(Buffer.from(out));
}
const end = enc.flush();
if (end.length) chunks.push(Buffer.from(end));
fs.writeFileSync(outFile, Buffer.concat(chunks));
console.log(`${outFile}: ${(samples.length / rate).toFixed(1)} s, ${(fs.statSync(outFile).size / 1024).toFixed(0)} KB`);
