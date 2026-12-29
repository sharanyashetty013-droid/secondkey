# SecondKey
A risky payment waits until someone you trust says yes. Testnet prototype, not audited; it cannot stop real UPI payments.

## Run
1. In remix.ethereum.org, add `contracts/SecondKey.sol`, compile, and deploy on Sepolia with MetaMask.
2. Paste the contract address into `frontend/config.js`.
3. `cd backend && go run .` then open http://localhost:8080
4. Optional AI check: set the `ANTHROPIC_API_KEY` environment variable first (API use is paid). Without it, English keyword rules are used. Never commit the key.

## Demo
Use two wallets with Sepolia test ETH: grandma and daughter. Grandma saves daughter as trusted person, checks the message and holds a payment. Daughter connects and presses Block.

## Hosting
GitHub Pages can serve the contents of `frontend/`, but the message check needs the Go server hosted elsewhere (keep the whole repo, run from `backend`). Set its URL in `config.js`.
If you host the AI check publicly, add a rate limit so strangers cannot spend your key.
