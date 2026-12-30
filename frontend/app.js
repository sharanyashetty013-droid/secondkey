const ABI = [
  "function setGuardian(address)", "function confirmGuardian()",
  "function lock(address) payable", "function approve(uint256)", "function refund(uint256)",
  "function count() view returns (uint256)",
  "function payments(uint256) view returns (address sender,address to,address guardian,uint256 amount,uint256 deadline,uint8 status)"
];
const $ = id => document.getElementById(id);
const say = t => $("status").textContent = t;
let contract, me;

async function connect() {
  if (!window.ethereum) return say("Install MetaMask first.");
  const provider = new ethers.BrowserProvider(window.ethereum);
  await provider.send("eth_requestAccounts", []);
  if ((await provider.getNetwork()).chainId !== 11155111n) return say("Switch MetaMask to Sepolia, then connect again.");
  if (!ethers.isAddress(CONFIG.contract)) return say("Put your contract address in config.js.");
  const signer = await provider.getSigner();
  me = await signer.getAddress();
  contract = new ethers.Contract(CONFIG.contract, ABI, signer);
  say("Connected: " + me);
  await setRole();
  await load();
}

async function send(action) {
  if (!contract) return say("Connect your wallet first.");
  try {
    const tx = await action();
    say("Waiting for the network...");
    await tx.wait();
    say("Done.");
    await load();
  } catch (e) {
    say("Failed: " + (e.reason || e.shortMessage || e.message));
  }
}

function button(label, onClick) {
  const b = document.createElement("button");
  b.textContent = label;
  b.onclick = onClick;
  return b;
}

async function load() {
  const rows = [];
  const total = Number(await contract.count());
  for (let i = total - 1; i >= 0; i--) {
    const p = await contract.payments(i);
    if ((document.body.dataset.role === "daughter" ? p.guardian : p.sender) !== me) continue;
    const row = document.createElement("div");
    row.className = "item";
    const held = Number(p.status) === 0;
    const until = new Date(Number(p.deadline) * 1000).toLocaleTimeString();
    row.textContent = `#${i}: ${ethers.formatEther(p.amount)} ETH to ${p.to}. ${["Held", "Sent", "Returned"][Number(p.status)]}` + (held ? `, approval closes ${until}. ` : ".");
    if (held) {
      if (p.guardian === me) row.append(button("Allow", () => send(() => contract.approve(i))));
      row.append(button("Block and return", () => send(() => contract.refund(i))));
    }
    rows.push(row);
  }
  $("list").replaceChildren(...rows);
  if (!rows.length) $("list").textContent = "No payments yet.";
}

async function check() {
  const box = $("result");
  box.textContent = "Checking...";
  try {
    const res = await fetch(CONFIG.api + "/api/check", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ text: $("msg").value }) });
    if (!res.ok) throw new Error(res.status);
    const r = await res.json();
    box.textContent = `Risk: ${r.risk} (checked by ${r.source}). ${r.reasons.join(". ")}. A low result does not mean it is safe.`;
  } catch {
    box.textContent = "Could not check. Is the backend running, and did you paste a message?";
  }
}

$("connect").onclick = () => connect().catch(e => say(e.message));
$("check").onclick = check;
$("save").onclick = () => send(() => contract.setGuardian($("guardian").value.trim()));
$("confirm").onclick = () => send(() => contract.confirmGuardian());
$("lock").onclick = () => send(() => contract.lock($("to").value.trim(), { value: ethers.parseEther($("amount").value.trim()) }));
setInterval(() => contract && load().catch(() => {}), 15000);
window.ethereum?.on("accountsChanged", () => location.reload());

ABI.push("function guardianOf(address) view returns (address)");
async function setRole() {
  let role = "grandma";
  if ((await contract.guardianOf(me)) === ethers.ZeroAddress) {
    const total = Number(await contract.count());
    for (let i = 0; i < total; i++) {
      if ((await contract.payments(i)).guardian === me) { role = "daughter"; break; }
    }
  }
  document.body.dataset.role = role;
  let side = $("side");
  if (!side) {
    side = document.createElement("aside");
    side.id = "side";
    document.querySelector("main").before(side);
  }
  side.innerText = role === "daughter"
    ? "Daughter\nTrusted person\n\n1. Call Grandma\n2. Block or allow"
    : "Grandma\nSender\n\n1. Choose trusted person\n2. Check the message\n3. Hold the payment";
}
