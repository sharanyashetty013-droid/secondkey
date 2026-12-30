<div align="center">

# 🔐 SecondKey

### One more key before your money leaves

A risky payment waits until someone you trust says yes.

[![Live demo](https://img.shields.io/badge/Live_demo-secondkey.vercel.app-2563eb?style=for-the-badge)](https://secondkey.vercel.app)

![Solidity](https://img.shields.io/badge/Solidity-363636?logo=solidity)
![Go](https://img.shields.io/badge/Go-00ADD8?logo=go&logoColor=white)
![JavaScript](https://img.shields.io/badge/JavaScript-F7DF1E?logo=javascript&logoColor=black)
![Network](https://img.shields.io/badge/Network-Sepolia_testnet-8b5cf6)

</div>

---

## 📸 Screenshots

![SecondKey home page](docs/home.png)

| Grandma's dashboard | Daughter's message check |
|---|---|
| ![Dashboard with returned payments](docs/dashboard.png) | ![Check message page](docs/check.png) |

## 😟 The problem

Scammers rush people into paying, often by pretending to be family or police. By the time anyone else hears about it, the money is gone.

## 💡 The idea

```mermaid
flowchart LR
    A[📩 Suspicious message] --> B[🔍 Check message]
    B --> C[⏳ Grandma holds payment]
    C --> D{👩 Daughter decides}
    D -->|Allow| E[✅ Receiver is paid]
    D -->|Block| F[↩️ Money returned]
```

## ✨ Features

- **Message check** shows a risk level and the warning signs
- **Payment hold** keeps the money in a smart contract
- **Trusted person** can allow the payment or block and return it
- **24-hour wait** before a new trusted person takes over
- **WhatsApp share** sends the same message to your trusted person

## 🎬 Try it

You need MetaMask and two wallets with Sepolia test ETH.

1. **Grandma** saves Daughter as her trusted person.
2. She pastes this into **Check message**:
   > Your power will be cut tonight. Pay the pending bill immediately or your connection will be blocked.
3. She holds a small payment.
4. **Daughter** connects and clicks **Block and return**.

## 🛠️ Run it locally

1. In [Remix](https://remix.ethereum.org), compile `contracts/SecondKey.sol` and deploy it on Sepolia.
2. Paste the contract address into `frontend/config.js`.
3. Start the server:

```bash
cd backend
go run .
```

4. Open http://localhost:8080

**Optional AI check:** set `ANTHROPIC_API_KEY` before starting (API use is paid). Without it, English keyword rules are used. Never commit the key.

## 📁 Project layout

| Folder | What's inside |
|---|---|
| `contracts/` | Solidity smart contract |
| `backend/` | Go server for the message check |
| `frontend/` | Web app, plus the Vercel function in `api/` |

## ⚠️ Honest limits

- Testnet prototype, **not audited**
- It **cannot stop real UPI payments**
- The keyword rules are English only and can miss scams
- Anyone with a shared link can read that message

---

<div align="center">

Built by [Sharanya L Shetty](https://github.com/sharanyashetty013-droid)

</div>
