// Makes a devnet-only test wallet for CI. Run it on your own computer. Never send real funds to it.
import {newWallet} from './lib/solana-test.mjs';
const w=newWallet();console.log('Address (public, paste into https://faucet.solana.com):\n'+w.address+'\n\nETERNAL_DEVNET_KEY (GitHub secret, do not share):\n'+w.secret());
