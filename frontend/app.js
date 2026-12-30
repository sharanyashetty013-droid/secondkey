const ABI = [
  "function setGuardian(address)", "function confirmGuardian()",
  "function lock(address) payable", "function approve(uint256)", "function refund(uint256)",
  "function count() view returns (uint256)",
  "function payments(uint256) view returns (address sender,address to,address guardian,uint256 amount,uint256 deadline,uint8 status)",
  "function guardianOf(address) view returns (address)",
  "function nextGuardian(address) view returns (address)",
  "function changeAt(address) view returns (uint256)"
];
const $ = id => document.getElementById(id);
const say = t => $("status").textContent = t;
const short = a => a.slice(0, 6) + "..." + a.slice(-4);
let contract, me, rows = [], filter = "";

const pages = {
  home: ["Dashboard", "Your payments at a glance", "See what is held, sent and returned."],
  trust: ["Trusted person", "Who checks your payments", "Pick someone you can call."],
  check: ["Check message", "Is this message a trick?", "Check it before you pay."],
  hold: ["Hold payment", "Pay with a second check", "The money waits until it is approved."]
};
function go(view) {
  document.body.dataset.view = view;
  ["title", "lead", "sub"].forEach((id, i) => $(id).textContent = pages[view][i]);
  document.querySelectorAll(".tab").forEach(t => t.classList.toggle("on", t.dataset.go === view));
}

async function connect() {
  if (!window.ethereum) return say("Install MetaMask first.");
  const provider = new ethers.BrowserProvider(window.ethereum);
  await provider.send("eth_requestAccounts", []);
  if ((await provider.getNetwork()).chainId !== 11155111n) return say("Switch MetaMask to Sepolia, then connect again.");
  const signer = await provider.getSigner();
  me = await signer.getAddress();
  contract = new ethers.Contract(CONFIG.contract, ABI, signer);
  $("addr").textContent = short(me);
  $("net").textContent = "Connected";
  $("dot").className = "live";
  $("connect").textContent = "Refresh";
  say("");
  await load();
}

async function load() {
  const all = [];
  const total = Number(await contract.count());
  for (let i = total - 1; i >= 0; i--) {
    const p = await contract.payments(i);
    if (p.sender === me || p.guardian === me) all.push({ i, p, state: ["Held", "Sent", "Returned"][Number(p.status)] });
  }
  const g = await contract.guardianOf(me);
  const daughter = g === ethers.ZeroAddress && all.some(r => r.p.guardian === me);
  rows = all.filter(r => (daughter ? r.p.guardian : r.p.sender) === me);
  document.body.dataset.role = daughter ? "daughter" : "grandma";
  $("role").textContent = daughter ? "Daughter" : "Grandma";
  $("avatar").textContent = daughter ? "D" : "G";
  $("addr").textContent = (daughter ? "Trusted person, " : "Sender, ") + short(me);
  if (daughter && ["trust", "hold"].includes(document.body.dataset.view)) go("home");

  const held = rows.filter(r => r.state === "Held");
  const eth = Number(ethers.formatEther(held.reduce((s, r) => s + r.p.amount, 0n))).toFixed(3);
  $("nAll").textContent = rows.length;
  $("nHeld").textContent = held.length;
  $("nBack").textContent = rows.filter(r => r.state === "Returned").length;
  $("nEth").textContent = $("hEth").textContent = eth;
  $("tName").textContent = $("hName").textContent = g === ethers.ZeroAddress ? "None" : short(g);
  const next = Number(await contract.changeAt(me)) ? await contract.nextGuardian(me) : g;
  $("tNext").textContent = next === g ? "None" : short(next);
  draw();
}

function button(label, onClick, cls = "") {
  const b = document.createElement("button");
  b.textContent = label;
  b.className = cls;
  b.onclick = onClick;
  return b;
}

function draw() {
  if (!contract) return;
  const q = $("search").value.trim().toLowerCase();
  const shown = rows.filter(r => (!filter || r.state === filter) && `#${r.i} ${r.p.to}`.toLowerCase().includes(q));
  $("list").replaceChildren(...shown.map(({ i, p, state }) => {
    const row = document.createElement("div");
    row.className = "item";
    const text = document.createElement("p");
    const open = Date.now() < Number(p.deadline) * 1000;
    text.textContent = `#${i}: ${ethers.formatEther(p.amount)} ETH to ${short(p.to)}` +
      (state === "Held" ? (open ? `, approval closes ${new Date(Number(p.deadline) * 1000).toLocaleTimeString()}` : ", approval time is over") : "");
    const tag = document.createElement("span");
    tag.className = "tag " + state;
    tag.textContent = state === "Held" ? "On hold" : state;
    row.append(text, tag);
    if (state === "Held") {
      if (p.guardian === me && open) row.append(button("Allow", () => send(() => contract.approve(i)), "quiet"));
      row.append(button("Block and return", () => send(() => contract.refund(i))));
    }
    return row;
  }));
  if (!shown.length) $("list").textContent = "Nothing to show here.";
}

async function send(action) {
  if (!contract) return say("Connect your wallet first.");
  try {
    const tx = await action();
    say("Waiting for the network...");
    await tx.wait();
    await load();
    say("Done.");
  } catch (e) {
    say("Failed: " + (e.reason || e.shortMessage || e.message));
  }
}

async function check() {
  const box = $("result");
  box.textContent = "Checking...";
  try {
    const res = await fetch(CONFIG.api + "/api/check", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ text: $("msg").value }) });
    if (!res.ok) throw new Error(res.status);
    const r = await res.json();
    $("cRisk").textContent = r.risk;
    $("cCount").textContent = r.reasons.length;
    $("cBy").textContent = r.source;
    box.replaceChildren(...[...r.reasons, "A low result does not mean it is safe."].map(t => {
      const p = document.createElement("p");
      p.textContent = t;
      return p;
    }));
  } catch {
    box.textContent = "Could not check. Is the backend running, and did you paste a message?";
  }
}

document.querySelectorAll(".tab").forEach(t => t.onclick = () => { say(""); go(t.dataset.go); });
document.querySelectorAll(".pill").forEach(b => b.onclick = () => {
  filter = b.dataset.f;
  document.querySelectorAll(".pill").forEach(x => x.classList.toggle("on", x === b));
  draw();
});
$("search").oninput = draw;
$("connect").onclick = () => connect().catch(e => say(e.message));
$("check").onclick = check;
$("sample").onclick = () => $("msg").value = "Police: pay now or you will be arrested. Do not tell anyone.";
$("save").onclick = () => send(() => contract.setGuardian($("guardian").value.trim()));
$("confirm").onclick = () => send(() => contract.confirmGuardian());
$("lock").onclick = () => send(() => contract.lock($("to").value.trim(), { value: ethers.parseEther($("amount").value.trim()) }));
setInterval(() => contract && load().catch(() => {}), 15000);
window.ethereum?.on("accountsChanged", () => location.reload());
go("home");
window.ethereum?.request({ method: "eth_accounts" }).then(a => a.length && connect()).catch(() => {});

const share = document.createElement("button");
share.textContent = "Send to trusted person";
share.className = "quiet";
share.id = "share";
share.onclick = () => {
  const text = $("msg").value.trim();
  if (!text) return say("Paste a message first.");
  const link = location.origin + location.pathname + "#m=" + encodeURIComponent(text);
  window.open("https://wa.me/?text=" + encodeURIComponent("Please check this before I pay: " + link), "_blank");
};
$("sample").after(" ", share);

function openShared() {
  if (!location.hash.startsWith("#m=")) return;
  $("msg").value = decodeURIComponent(location.hash.slice(3));
  go("check");
  document.body.classList.add("shared");
  $("msg").readOnly = true;
  $("lead").textContent = "Message shared with you";
  $("sub").textContent = "Read the result, then call before allowing any payment.";
  check();
}
window.addEventListener("hashchange", openShared);
openShared();
