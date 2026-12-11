const expected = {
  nodeVersion: "6.1.0",
  l1ChainId: 11155111,
  rollupVersion: 679261766,
  rollupAddress: "0x1f435a7f2da358caf887a470faeee7d5d5f4efba",
  inboxAddress: "0x7cdc32dd7d008870a95f1837ffd7229ef676ef8a",
};

const nodeUrl = process.env.NODE_URL ?? "https://aztec-testnet.drpc.org";
const drandUrl = process.env.DRAND_URL ?? "https://api.drand.sh";
const drandChain =
  process.env.DRAND_CHAIN ??
  "52db9ba70e0cc0f6eaf7803dd07447a1f5477735fd3f661792ba94600c84e971";

const response = await fetch(nodeUrl, {
  method: "POST",
  headers: { "content-type": "application/json" },
  body: JSON.stringify({
    jsonrpc: "2.0",
    id: 1,
    method: "node_getNodeInfo",
    params: [],
  }),
});

if (!response.ok) {
  console.error(`Aztec RPC ${nodeUrl} ответил ${response.status}`);
  process.exit(1);
}

const payload = await response.json();
const info = payload.result;
if (!info) {
  console.error(JSON.stringify(payload));
  process.exit(1);
}

const actual = {
  nodeVersion: info.nodeVersion,
  l1ChainId: info.l1ChainId,
  rollupVersion: info.rollupVersion,
  rollupAddress: info.l1ContractAddresses.rollupAddress.toLowerCase(),
  inboxAddress: info.l1ContractAddresses.inboxAddress.toLowerCase(),
};

const mismatches = Object.keys(expected).filter(
  (key) => String(actual[key]) !== String(expected[key]),
);

console.log(`RPC ${nodeUrl}`);
console.log(`node ${actual.nodeVersion}, chain ${actual.l1ChainId}, rollup ${actual.rollupVersion}`);
console.log(`rollup ${actual.rollupAddress}`);
console.log(`inbox ${actual.inboxAddress}`);

const beacon = await fetch(`${drandUrl}/${drandChain}/public/latest`);
if (!beacon.ok) {
  console.error(`drand ответил ${beacon.status}`);
  process.exit(1);
}
const round = await beacon.json();
console.log(`drand quicknet round ${round.round}`);

if (mismatches.length > 0) {
  for (const key of mismatches) {
    console.error(`${key}: сеть ${actual[key]}, в репозитории ${expected[key]}`);
  }
  process.exit(1);
}

console.log("сеть совпадает с зафиксированной версией");
