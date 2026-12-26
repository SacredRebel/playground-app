import { Planned } from '../components/kit/Planned';
import {useEffect, useState} from 'react';
import {Link, useLocation} from 'react-router-dom';
import {Grid, List} from 'lucide-react';
import {Page, EmptyState} from '../components/kit/Page';
import {Fold, FoldGroup, Row} from '../components/wallet/Section';
import {HoloIdCard} from '../components/wallet/HoloIdCard';
import {Button} from '../components/ui/button';
import {Input} from '../components/ui/input';
import {Tabs, TabsContent, TabsList, TabsTrigger} from '../components/ui/tabs';
import {useIdentity} from '../contexts/IdentityContext';
import {backend} from '../lib/playground/client';
import {readLibrary} from '../lib/playground/world-library';
import {getDevnetLamports, formatLamports, isSolanaAddress, getDevnetTokenBalance, walletChallenge, verifyLocalSignature} from '../lib/playground/devnet';
import {Note} from '../components/kit/Chip';

type Phantom = {isPhantom?: boolean; connect: () => Promise<{publicKey: {toString(): string}}>; signMessage: (message: Uint8Array, display?: string) => Promise<{signature: Uint8Array; publicKey: {toString(): string}}>};
type Ethereum = {request: (args: {method: string}) => Promise<string[]>};

// Paul's original wallet content, kept as clearly labelled demo data until the community ledger (B-08) exists.
const accounts = [['Main wallet', '12,540.32 USD', 'multi-chain'], ['Ethereum', '2.45 ETH', 'blockchain'], ['Bitcoin', '0.052 BTC', 'blockchain'], ['Polygon', '450.8 MATIC', 'blockchain']];
const tokens = [['Ethereum', '2.45 ETH · Ethereum', '$7,840', '+2.1%'], ['Bitcoin', '0.052 BTC · Bitcoin', '$2,080', '-0.8%'], ['Polygon', '450.8 MATIC · Polygon', '$360', '+5.2%'], ['USD Coin', '5,000 USDC · Ethereum', '$5,000', '0%'], ['Chainlink', '125.5 LINK · Ethereum', '$1,630', '+3.4%']];
const holdings = [['Physical land plot · Sulphur Mountain', 'Real estate · 1 plot · Sulphur Mountain Project', '$45,000', '+3.2%']];
const investments = [['Virtual Real Estate Fund', 'REITs · 150 shares', '$15,000', '+5.2%'], ['Gaming Token Portfolio', 'Crypto fund · 85 shares', '$8,500', '-2.1%'], ['AI Startup Equity', 'Equity · 50 shares', '$25,000', '+12.8%']];
const history = [['Receive', '2 hours ago', '+0.05 BTC', '+$2,100'], ['Send', '1 day ago', '-150 MATIC', '-$120'], ['Swap', '3 days ago', 'ETH → USDC', '$1,600'], ['Receive', '1 week ago', '+500 USDC', '+$500']];
const items = {
  nfts: [['Cosmic Explorer #1234', 'Avatar · Legendary', '2.5 ETH'], ['Virtual Land Plot #567', 'Real estate · Epic', '1.8 ETH'], ['AI Assistant Core', 'Utility · Rare', '0.5 ETH'], ['Playground Key #89', 'Access · Common', '0.2 ETH']],
  gaming: [['Legendary Sword', 'Weapon · Fantasy Quest', 'Level 85'], ['Dragon Mount', 'Mount · Sky Realm', 'Level 92'], ['Magic Staff', 'Weapon · Wizard Wars', 'Level 78']],
  files: [['AI Model - GPT Fine-tune', 'AI model · 2.3 GB', '2024-01-15'], ['Project Template Pack', 'Template · 145 MB', '2024-01-10'], ['Custom Voice Model', 'Voice AI · 500 MB', '2024-01-08'], ['3D World Environment', '3D asset · 1.8 GB', '2024-01-05']],
};
const itemTabs = [['mine', 'My assets'], ['nfts', 'NFTs'], ['gaming', 'Gaming'], ['files', 'Digital files'], ['create', 'Create']];

// The label stands on the group once, and again beside the numbers when a row is open.
const DEMO = <p className="text-xs text-primary">Demo data · not yours</p>;
const Money = ({rows}: {rows: string[][]}) => <ul className="space-y-2">{rows.map(([title, detail, value, change]) => <Row key={title + detail} title={title} detail={detail} end={<><span className="block font-semibold">{value}</span><span className="text-xs text-muted-foreground">{change}</span></>}/>)}</ul>;

export default function Wallet() {
  const {session} = useIdentity();
  const {hash, key} = useLocation();
  const [address, setAddress] = useState(''), [balance, setBalance] = useState<string | null>(null), [token, setToken] = useState<string | null>(null);
  const [note, setNote] = useState(''), [busy, setBusy] = useState(false), [checked, setChecked] = useState(''), [eth, setEth] = useState('');
  const [connectOpen, setConnectOpen] = useState(false);
  const [tab, setTab] = useState('mine'), [query, setQuery] = useState(''), [view, setView] = useState<'grid' | 'list'>('grid');
  const mint = import.meta.env.VITE_LEMU_DEVNET_MINT || '';
  const worlds = readLibrary(session?.user.id ?? 'preview');
  // The Assets tab opens its section and brings it into view.
  useEffect(() => {
    if (hash === '#wallets') { setConnectOpen(true); return; }
    if (hash !== '#assets') return;
    setTab('mine');
    const el = document.getElementById('assets') as HTMLDetailsElement | null;
    if (el) { el.open = true; el.scrollIntoView(); }
  }, [hash, key]);

  async function lookup(a: string) {
    setBusy(true); setBalance(null); setToken(null);
    try {
      setBalance(formatLamports(await getDevnetLamports(a))); setChecked(a);
      if (mint) { const t = await getDevnetTokenBalance(a, mint); setToken(t.baseUnits + ' base units' + (t.decimals === null ? ' (no accounts)' : ', decimals ' + t.decimals)); }
    } catch (e) { setNote(e instanceof Error ? e.message : 'Read failed'); } finally { setBusy(false); }
  }
  async function connect() {
    setBusy(true); setNote('');
    try {
      const provider = (window as Window & {phantom?: {solana?: Phantom}}).phantom?.solana;
      if (!provider?.isPhantom) throw Error('Phantom not detected; enter a public address.');
      const a = (await provider.connect()).publicKey.toString();
      if (!isSolanaAddress(a)) throw Error('Invalid address');
      setAddress(a);
      if (session && backend) {
        const challenge = await backend.functions.invoke('wallet-proof', {body: {action: 'challenge', address: a}});
        if (challenge.error || !challenge.data?.message) throw Error('Account challenge unavailable');
        const signed = await provider.signMessage(new TextEncoder().encode(challenge.data.message), 'utf8');
        if (signed.publicKey.toString() !== a) throw Error('Wrong wallet');
        const proof = await backend.functions.invoke('wallet-proof', {body: {action: 'confirm', address: a, id: challenge.data.id, signature: btoa(String.fromCharCode(...signed.signature))}});
        if (proof.error || !proof.data?.linked) throw Error('Account proof rejected');
        setNote('Verified devnet wallet linked to your account. No payout is authorized.');
      } else {
        const message = walletChallenge(a, location.origin, crypto.randomUUID(), new Date(Date.now() + 120000).toISOString());
        const signed = await provider.signMessage(message, 'utf8');
        if (signed.publicKey.toString() !== a || !await verifyLocalSignature(a, message, signed.signature)) throw Error('Signature verification failed');
        setNote('Local ownership signature verified for this session only. Not linked to your account or rewards.');
      }
      await lookup(a);
    } catch (e) { setNote(e instanceof Error ? e.message : 'Connection cancelled'); } finally { setBusy(false); }
  }
  // Address only: no signature, no transaction, nothing stored.
  async function connectMetaMask() {
    const ethereum = (window as Window & {ethereum?: Ethereum}).ethereum;
    if (!ethereum) { setNote('MetaMask not detected in this browser.'); return; }
    try { setEth((await ethereum.request({method: 'eth_requestAccounts'}))[0] ?? ''); setNote(''); } catch { setNote('MetaMask connection cancelled.'); }
  }
  const copy = (a: string) => void navigator.clipboard.writeText(a).then(() => setNote('Address copied.'), () => setNote('Could not copy the address.'));

  const list = (rows: string[][]) => {
    const shown = rows.filter(r => r.join(' ').toLowerCase().includes(query.trim().toLowerCase()));
    if (!shown.length) return <EmptyState emoji="🔎" title="Nothing matches">Try another word.</EmptyState>;
    return <ul className={view === 'grid' ? 'grid gap-2 sm:grid-cols-2' : 'space-y-2'}>{shown.map(([title, detail, end]) => <Row key={title} title={title} detail={detail} end={end}/>)}</ul>;
  };

  return (
    <Page emoji="👛" eyebrow="Test network only" title="Wallet" purpose="Your ID, test balance and assets." note={<Note kind="test">Solana devnet · test assets only. No real money or transactions. No keys or seed phrases requested.</Note>}>
      {/* Like a phone's wallet: your ID card on top, one button to connect, then calm rows that open in place. */}
      <div className="grid gap-5 lg:grid-cols-[minmax(0,420px)_minmax(0,1fr)] lg:items-start">
      <div className="mx-auto w-full max-w-[420px] space-y-3 lg:mx-0">
        <HoloIdCard balance={balance}/>
        <section id="wallets" aria-label="Your wallets" className="scroll-mt-24 space-y-3">
          <Button className="min-h-12 w-full rounded-full text-base" aria-expanded={connectOpen} aria-controls="wallet-connect" onClick={() => setConnectOpen(o => !o)}>{connectOpen ? 'Close' : balance !== null || eth ? 'Wallet connected · change' : 'Connect a wallet'}</Button>
          <div id="wallet-connect" hidden={!connectOpen} className="pg-in-place space-y-3 rounded-3xl border bg-card p-4">
            <p className="text-sm text-muted-foreground">Connect a wallet you control. Playground only reads public addresses.</p>
            <div className="grid gap-2">
              <Button className="h-auto min-h-11 whitespace-normal" variant="outline" onClick={connect} disabled={busy}>Connect Phantom and sign ownership message</Button>
              <Button className="min-h-11" variant="outline" onClick={connectMetaMask}>Connect MetaMask (address only)</Button>
            </div>
            <form className="space-y-2" onSubmit={e => { e.preventDefault(); void lookup(address.trim()); }}>
              <label htmlFor="solana-address" className="text-sm">Public Solana address</label>
              <div className="flex flex-col gap-2 sm:flex-row"><Input id="solana-address" className="min-h-11" autoComplete="off" autoCapitalize="none" spellCheck={false} value={address} onChange={e => { setAddress(e.target.value); setBalance(null); setToken(null); setNote(''); }}/>
              <Button className="min-h-11 shrink-0" variant="outline" disabled={busy || !isSolanaAddress(address.trim())}>Read devnet balance</Button></div>
              {!isSolanaAddress(address.trim()) && <p className="text-xs text-muted-foreground">Paste a public Solana devnet address to read its balance.</p>}
            </form>
            <div className="flex flex-wrap gap-2"><Planned>Transfer / swap disabled</Planned><Planned>Send</Planned><Planned>Bridge</Planned></div>
            <p className="text-sm text-muted-foreground">Transfers, swaps and bridges are disabled: this is a test wallet.</p>
          </div>
          {eth && <div className="flex flex-wrap items-center gap-2 rounded-2xl border px-4 py-2"><span className="break-all text-sm">MetaMask: {eth}</span><Button size="sm" variant="ghost" onClick={() => copy(eth)}>Copy</Button></div>}
          {balance !== null && <div className="break-all rounded-2xl border p-4"><p>{balance} devnet SOL</p><p className="text-xs">{checked}</p>{token !== null && <p>Configured test mint: {token}</p>}<Button size="sm" variant="ghost" onClick={() => copy(checked)}>Copy address to receive</Button></div>}
          <p role="status" className="text-sm empty:hidden">{note}</p>
        </section>
      </div>

      {/* What is yours comes first; every example number stands after it, in one quieter group with one label. */}
      <div className="space-y-6">
      <section aria-labelledby="yours" className="space-y-3">
      <h2 id="yours" className="px-1 text-lg font-semibold">Yours</h2>
      <Fold id="tokens" emoji="🪙" title="Tokens" summary={'LEMU · community token · test · ' + (token ?? 'No balance read')}>
        <p className="text-sm text-muted-foreground">LEMU is the Lemuria community token. It is a test token on devnet, with no money value.</p>
        <ul><Row title="LEMU · community token · test" detail={mint ? 'Devnet test mint configured; not a production token.' : 'LEMU test mint not configured.'} end={token ?? 'No balance read'}/></ul>
      </Fold>

      <Fold id="assets" emoji="🎒" title="Items" count={worlds.length} summary="“My assets” is what you made on this device. The other tabs show demo items.">
        <Tabs value={tab} onValueChange={setTab}>
          <TabsList className="flex h-auto w-full flex-wrap justify-start gap-1">{itemTabs.map(([v, label]) => <TabsTrigger key={v} value={v} className="min-h-11">{label}</TabsTrigger>)}</TabsList>
          <TabsContent value="mine" className="space-y-3">
            <p className="text-sm text-muted-foreground">Worlds and plans you made, saved on this device. They are designs, not tokens.</p>
            {worlds.length ? <ul className="space-y-2">{worlds.map(w => <Row key={w.id} title={w.layout.name} end={`${w.layout.pieces.length} pieces · concept`}/>)}</ul> : <EmptyState emoji="🏗️" title="No saved worlds yet">Build one in the World Builder and save it on this device.</EmptyState>}
            <div className="flex flex-wrap gap-2"><Button asChild variant="outline"><Link to="/world-builder">World Builder</Link></Button><Button asChild variant="outline"><Link to="/asset-studio">Asset studio</Link></Button></div>
          </TabsContent>
          {(['nfts', 'gaming', 'files'] as const).map(k => (
            <TabsContent key={k} value={k} className="space-y-3">
              {DEMO}
              <div className="flex gap-2">
                <Input aria-label="Search your items" placeholder="Search items..." value={query} onChange={e => setQuery(e.target.value)} className="h-11"/>
                <Button aria-label="Grid view" aria-pressed={view === 'grid'} variant={view === 'grid' ? 'default' : 'outline'} className="h-11 w-11 shrink-0 p-0" onClick={() => setView('grid')}><Grid className="h-4 w-4"/></Button>
                <Button aria-label="List view" aria-pressed={view === 'list'} variant={view === 'list' ? 'default' : 'outline'} className="h-11 w-11 shrink-0 p-0" onClick={() => setView('list')}><List className="h-4 w-4"/></Button>
              </div>
              {list(items[k])}
            </TabsContent>
          ))}
          <TabsContent value="create" className="grid gap-2 sm:grid-cols-3">
            <Button asChild variant="outline" className="h-auto min-h-11 py-3"><Link to="/world-builder">Build a world</Link></Button>
            <Button asChild variant="outline" className="h-auto min-h-11 py-3"><Link to="/asset-studio">Plan an AI asset</Link></Button>
            <Planned reason="Minting is not available on this test wallet" className="rounded-md">Mint an NFT — not available</Planned>
          </TabsContent>
        </Tabs>
      </Fold>

      <Fold id="rewards" emoji="🎁" title="Rewards" summary="No rewards yet">
        <p className="flex flex-wrap items-center gap-x-4 text-sm">Token rewards are switched off. <Link className="inline-flex min-h-11 items-center underline" to="/progress">See your verified mission XP</Link></p>
      </Fold>
      </section>

      <FoldGroup title="Demo data · not yours">
      <Fold flat id="history" emoji="🕰️" title="History" count={history.length}>
        {DEMO}
        <Money rows={history}/>
      </Fold>
      <Fold flat emoji="📊" title="Portfolio at a glance" count={accounts.length + tokens.length}>
        {DEMO}
        <dl className="grid grid-cols-2 gap-2 sm:grid-cols-4">{[['$93,500', 'Total portfolio'], ['128', 'Total assets'], ['23', 'NFTs owned'], ['12', 'Worlds created']].map(([n, label]) => <div key={label} className="rounded-2xl border p-3"><dd className="text-2xl font-semibold">{n}</dd><dt className="text-xs text-muted-foreground">{label}</dt></div>)}</dl>
        <ul className="grid gap-2 sm:grid-cols-2">{accounts.map(([name, amount, kind]) => <Row key={name} title={name} detail={kind} end={amount}/>)}</ul>
        <Money rows={tokens}/>
      </Fold>

      <Fold flat id="holdings" emoji="🏡" title="Community holdings and real-world assets" summary="Real holdings will come from each community’s ledger. Nothing is offered for sale; tokenizing property needs legal review first." count={holdings.length}>
        {DEMO}
        <Money rows={holdings}/>
      </Fold>

      <Fold flat id="investments" emoji="📈" title="Investments" summary="The trading simulator is here too." count={investments.length}>
        {DEMO}
        <Money rows={investments}/>
        <Button asChild variant="outline" className="min-h-11"><Link to="/invest">Open the trading simulator</Link></Button>
      </Fold>
      </FoldGroup>

      </div>
      </div>
    </Page>
  );
}
