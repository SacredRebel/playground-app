import { Planned } from '../components/kit/Planned';
import {useEffect, useMemo, useState} from 'react';
import {Link} from 'react-router-dom';
import {Area, AreaChart, Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis} from 'recharts';
import {Page, EmptyState} from '../components/kit/Page';
import {Glyph} from '../components/theme/Glyph';
import {EarlierIdeas} from '../components/kit/EarlierIdeas';
import {Section, Row} from '../components/wallet/Section';
import {assets, loadAlerts, saveAlerts, series, lastPrice, triggered, type Alert} from '../components/wallet/simulator';
import {Button} from '../components/ui/button';
import {Input} from '../components/ui/input';
import {Tabs, TabsContent, TabsList, TabsTrigger} from '../components/ui/tabs';
import {useSettings} from '../contexts/SettingsContext';
import {canReserve} from '../lib/playground/reward-guards';

const portfolio = [{symbol: 'BTC', amount: 0.025, value: 1155, change: 2.5}, {symbol: 'ETH', amount: 0.8, value: 2560, change: -1.2}, {symbol: 'ADA', amount: 450, value: 562, change: 4.8}];
const total = portfolio.reduce((s, h) => s + h.value, 0);
const select = 'h-11 w-full rounded-md border bg-background px-3';
const money = (n: number) => '$' + n.toLocaleString();

export default function Invest() {
  const {settings} = useSettings();
  const [symbol, setSymbol] = useState<string>('BTC'), [step, setStep] = useState(0);
  const [side, setSide] = useState<'buy' | 'sell'>('buy'), [order, setOrder] = useState('');
  const [amount, setAmount] = useState('100'), [note, setNote] = useState('');
  const [alerts, setAlerts] = useState<Alert[]>(loadAlerts), [direction, setDirection] = useState<Alert['direction']>('above'), [target, setTarget] = useState('');
  useEffect(() => { const t = setInterval(() => setStep(s => s + 1), 5000); return () => clearInterval(t); }, []);

  const data = useMemo(() => series(symbol, step), [symbol, step]);
  const price = data[data.length - 1].price;
  const change = (price - data[0].price) / data[0].price * 100;
  const hits = settings.priceAlerts ? triggered(alerts, step) : [];
  const keep = (next: Alert[]) => { setAlerts(next); saveAlerts(next); };
  const addAlert = () => { const p = Number(target); if (p > 0) { keep([...alerts, {id: crypto.randomUUID(), symbol, direction, price: p}]); setTarget(''); } };

  return (
    <Page emoji="📈" eyebrow="Trading simulator · under your wallet · practice only" title="Practice trading" purpose="Made-up prices and a made-up portfolio. No market, exchange, orders or real funds.">
      <p role="note" className="rounded-3xl border border-dashed border-primary/70 p-4">Demo Data · deterministic practice numbers. Nothing here is a real price, holding or trade, and trading stays disabled.</p>
      {hits.length > 0 && <p role="alert" className="rounded-3xl border bg-card p-4"><Glyph e="🔔"/> Simulated alert: {hits.map(a => `${a.symbol} is ${a.direction} ${money(a.price)}`).join(' · ')}</p>}
      <Section emoji="🧮" title="Test budget check" hint="Simulated funded budget: 1,000 base units · reserved: 200 · settled: 300">
          <label className="block max-w-sm text-sm">Requested base units<Input className="mt-1 min-h-11" inputMode="numeric" value={amount} onChange={e => setAmount(e.target.value)}/></label>
          <Button className="min-h-11" onClick={() => { try { setNote(canReserve('1000', '200', '300', amount) ? 'Simulation: fits available budget. No funds reserved.' : 'Simulation: exceeds available budget or is zero.'); } catch { setNote('Enter a nonnegative integer amount.'); } }}>Check simulated budget</Button>
          <p role="status">{note}</p>
        </Section>
      <EarlierIdeas>
      <p className="text-sm text-muted-foreground">Made-up BTC, ETH and ADA prices, holdings and alerts. Practice only: nothing here is a real price or trade, and trading stays disabled.</p>
      <Tabs defaultValue="trading" className="space-y-4">
        <TabsList className="flex h-auto w-full flex-wrap justify-start gap-1">
          {[['trading', 'Live Trading'], ['portfolio', 'Portfolio'], ['analytics', 'Analytics'], ['alerts', 'Alerts']].map(([v, label]) => <TabsTrigger key={v} value={v} className="min-h-11">{label}</TabsTrigger>)}
        </TabsList>

        <TabsContent value="trading" className="space-y-4">
          <Section title={`${symbol}/USD`} hint={`${money(price)} · ${change >= 0 ? '+' : ''}${change.toFixed(2)}% over this made-up day`} demo>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">{assets.map(a => <Button key={a.symbol} aria-pressed={symbol === a.symbol} variant={symbol === a.symbol ? 'default' : 'outline'} className="h-auto min-h-11 flex-col" onClick={() => setSymbol(a.symbol)}><span>{a.symbol} · {a.name}</span><span className="text-xs opacity-80">{money(lastPrice(a.symbol, step))}</span></Button>)}</div>
            <div className="h-64 w-full min-w-0">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={data}>
                  <CartesianGrid strokeDasharray="3 3" opacity={0.2}/>
                  <XAxis dataKey="time"/><YAxis domain={['auto', 'auto']} width={56}/>
                  <Tooltip formatter={(v: number) => [money(v), 'Simulated price']}/>
                  <Area type="monotone" dataKey="price" stroke="var(--pg-accent)" fill="var(--pg-accent)" fillOpacity={0.15} strokeWidth={2} isAnimationActive={false}/>
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </Section>
          <Section emoji="⚖️" title="Quick trade" hint="See what an order would look like. It cannot be sent.">
            <div className="flex gap-2">{(['buy', 'sell'] as const).map(s => <Button key={s} aria-pressed={side === s} variant={side === s ? 'default' : 'outline'} className="min-h-11 flex-1 capitalize" onClick={() => setSide(s)}>{s}</Button>)}</div>
            <label className="block text-sm">Amount (USD)<Input type="number" min="0" placeholder="0.00" value={order} onChange={e => setOrder(e.target.value)}/></label>
            <p className="text-sm">Order type: Market order · Limit order · Stop loss <span className="text-muted-foreground">(planned; practice orders are market only)</span></p>
            <p className="text-sm">{side === 'buy' ? 'Buy' : 'Sell'} {symbol} at simulated {money(price)} · simulated fee $2.50 · total {money((Number(order) || 0) + 2.5)}</p>
            <Planned reason="Trading stays disabled: practice only">Execute trade — disabled</Planned>
          </Section>
        </TabsContent>

        <TabsContent value="portfolio">
          <Section title="Practice holdings" hint={`Total ${money(total)}`} demo>
            <ul className="space-y-2">{portfolio.map(h => <Row key={h.symbol} title={h.symbol} detail={`${h.amount} ${h.symbol}`} end={<>{money(h.value)} · {h.change > 0 ? '+' : ''}{h.change}%</>}/>)}</ul>
          </Section>
        </TabsContent>

        <TabsContent value="analytics" className="space-y-4">
          <Section title="Performance" demo>
            <div className="h-56 w-full min-w-0">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={portfolio}><CartesianGrid strokeDasharray="3 3" opacity={0.2}/><XAxis dataKey="symbol"/><YAxis width={48}/><Tooltip/><Bar dataKey="value" fill="var(--pg-accent)" isAnimationActive={false}/></BarChart>
              </ResponsiveContainer>
            </div>
          </Section>
          <Section title="Risk assessment" demo>
            <ul className="space-y-2"><Row title="Portfolio volatility" end="Medium"/><Row title="Diversification score" end="Good"/><Row title="Risk / reward ratio" end="1 : 2.4"/></ul>
          </Section>
        </TabsContent>

        <TabsContent value="alerts">
          <Section emoji="🔔" title="Price alerts" hint="Alerts watch the simulated price while this page is open. Kept on this device.">
            {!settings.priceAlerts && <p className="text-sm">Price alerts are off. <Link className="underline" to="/settings?tab=notifications">Turn them on in Settings</Link>.</p>}
            <form className="grid gap-2 sm:grid-cols-4" onSubmit={e => { e.preventDefault(); addAlert(); }}>
              <select aria-label="Alert asset" className={select} value={symbol} onChange={e => setSymbol(e.target.value)}>{assets.map(a => <option key={a.symbol}>{a.symbol}</option>)}</select>
              <select aria-label="Alert direction" className={select} value={direction} onChange={e => setDirection(e.target.value as Alert['direction'])}><option value="above">goes above</option><option value="below">goes below</option></select>
              <Input aria-label="Alert price in USD" type="number" min="0" step="any" placeholder={String(price)} value={target} onChange={e => setTarget(e.target.value)} className="h-11"/>
              <Button className="h-11" disabled={!(Number(target) > 0)}>Create alert</Button>
            </form>
            {!(Number(target) > 0) && <p className="text-xs text-muted-foreground">Enter a price above 0 to create an alert.</p>}
            {alerts.length ? <ul className="space-y-2">{alerts.map(a => <Row key={a.id} title={`${a.symbol} ${a.direction} ${money(a.price)}`} end={<Button size="sm" variant="ghost" onClick={() => keep(alerts.filter(x => x.id !== a.id))}>Remove</Button>}/>)}</ul> : <EmptyState emoji="🔕" title="No alerts yet"/>}
          </Section>
        </TabsContent>
      </Tabs>
      </EarlierIdeas>
      <Button asChild variant="outline" className="min-h-11"><Link to="/wallet">Back to your wallet</Link></Button>
    </Page>
  );
}
