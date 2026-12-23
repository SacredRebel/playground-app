import { Planned } from '../components/kit/Planned';
import {useEffect, useMemo, useState} from 'react';
import {Link} from 'react-router-dom';
import {Area, AreaChart, Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis} from 'recharts';
import {Page, EmptyState} from '../components/kit/Page';
import {Glyph} from '../components/theme/Glyph';
import {Fold, Section, Row} from '../components/wallet/Section';
import {assets, loadAlerts, saveAlerts, series, lastPrice, triggered, type Alert} from '../components/wallet/simulator';
import {Button} from '../components/ui/button';
import {Input} from '../components/ui/input';
import {useSettings} from '../contexts/SettingsContext';
import {canReserve} from '../lib/playground/reward-guards';
import {Note} from '../components/kit/Chip';

const portfolio = [{symbol: 'BTC', amount: 0.025, value: 1155, change: 2.5}, {symbol: 'ETH', amount: 0.8, value: 2560, change: -1.2}, {symbol: 'ADA', amount: 450, value: 562, change: 4.8}];
const total = portfolio.reduce((s, h) => s + h.value, 0);
const select = 'h-11 w-full rounded-md border bg-background px-3';
const money = (n: number) => '$' + n.toLocaleString();

export default function Invest() {
  const {settings} = useSettings();
  const [symbol, setSymbol] = useState<string>('BTC'), [step, setStep] = useState(0);
  const [side, setSide] = useState<'buy' | 'sell'>('buy'), [order, setOrder] = useState('');
  const [amount, setAmount] = useState('100'), [note, setNote] = useState(''), [review, setReview] = useState(false);
  const [alerts, setAlerts] = useState<Alert[]>(loadAlerts), [direction, setDirection] = useState<Alert['direction']>('above'), [target, setTarget] = useState('');
  useEffect(() => { const t = setInterval(() => setStep(s => s + 1), 5000); return () => clearInterval(t); }, []);

  const data = useMemo(() => series(symbol, step), [symbol, step]);
  const price = data[data.length - 1].price;
  const change = (price - data[0].price) / data[0].price * 100;
  const hits = settings.priceAlerts ? triggered(alerts, step) : [];
  const keep = (next: Alert[]) => { setAlerts(next); saveAlerts(next); };
  const addAlert = () => { const p = Number(target); if (p > 0) { keep([...alerts, {id: crypto.randomUUID(), symbol, direction, price: p}]); setTarget(''); } };

  return (
    <Page emoji="📈" eyebrow="Trading simulator · under your wallet · practice only" title="Practice trading" purpose="Made-up prices and a made-up portfolio. No market, exchange, orders or real funds." note={<Note kind="demo" label="Practice only · made-up prices">Demo Data · deterministic practice numbers. Nothing here is a real price, holding or trade, and trading stays disabled.</Note>}>
      {hits.length > 0 && <p role="alert" className="rounded-3xl border bg-card p-4"><Glyph e="🔔"/> Simulated alert: {hits.map(a => `${a.symbol} is ${a.direction} ${money(a.price)}`).join(' · ')}</p>}
      {/* A clean simulator: practice balance, one chart, a list, one ticket with a review step, and history. Made-up numbers only. */}
      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,360px)] lg:items-start">
        <div className="min-w-0 space-y-4">
          <Section title="Practice balance" hint={`Total ${money(total)} · made-up portfolio`} demo>
            <ul className="space-y-2">{portfolio.map(h => <Row key={h.symbol} title={h.symbol} detail={`${h.amount} ${h.symbol}`} end={<>{money(h.value)} · {h.change > 0 ? '+' : ''}{h.change}%</>}/>)}</ul>
          </Section>
          <Section title={`${symbol}/USD`} hint={`${money(price)} · ${change >= 0 ? '+' : ''}${change.toFixed(2)}% over this made-up day`} demo>
            <div role="group" aria-label="Asset" className="-mx-1 flex gap-1 overflow-x-auto px-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">{assets.map(a => <button key={a.symbol} type="button" aria-pressed={symbol === a.symbol} className={'flex min-h-11 shrink-0 flex-col items-start rounded-2xl border px-3 py-1.5 text-left text-sm outline-none transition-colors duration-150 focus-visible:ring-2 focus-visible:ring-[var(--pg-accent)] ' + (symbol === a.symbol ? 'border-[var(--pg-accent)] bg-[color-mix(in_srgb,var(--pg-accent)_14%,transparent)] font-semibold' : 'hover:border-[color-mix(in_srgb,var(--pg-accent)_50%,transparent)]')} onClick={() => setSymbol(a.symbol)}><span>{a.symbol} · {a.name}</span><span className="text-xs text-muted-foreground">{money(lastPrice(a.symbol, step))}</span></button>)}</div>
            <div className="h-56 w-full min-w-0 sm:h-64">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={data}>
                  <CartesianGrid strokeDasharray="3 3" opacity={0.2}/>
                  <XAxis dataKey="time" tick={{fontSize: 11}}/><YAxis domain={['auto', 'auto']} width={56} tick={{fontSize: 11}}/>
                  <Tooltip formatter={(v: number) => [money(v), 'Simulated price']}/>
                  <Area type="monotone" dataKey="price" stroke="var(--pg-accent)" fill="var(--pg-accent)" fillOpacity={0.15} strokeWidth={2} isAnimationActive={false}/>
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </Section>
        </div>
        <Section emoji="⚖️" title="Ticket" hint="See what an order would look like. It cannot be sent.">
          {!review ? <form className="space-y-3" onSubmit={e => { e.preventDefault(); if (Number(order) > 0) setReview(true); }}>
            <div className="grid grid-cols-2 gap-1 rounded-full bg-[color-mix(in_srgb,var(--pg-text)_6%,transparent)] p-1">{(['buy', 'sell'] as const).map(s => <button key={s} type="button" aria-pressed={side === s} className={'min-h-11 rounded-full text-sm font-medium capitalize outline-none focus-visible:ring-2 focus-visible:ring-[var(--pg-accent)] ' + (side === s ? 'bg-[var(--pg-card)] shadow-sm' : 'text-muted-foreground')} onClick={() => setSide(s)}>{s}</button>)}</div>
            <label className="block text-sm">Amount (USD)<Input className="mt-1 h-11" type="number" inputMode="decimal" min="0" step="any" placeholder="0.00" value={order} onChange={e => setOrder(e.target.value)}/></label>
            <p className="text-sm">Order type: Market order · Limit order · Stop loss <span className="text-muted-foreground">(planned; practice orders are market only)</span></p>
            <Button className="min-h-11 w-full" disabled={!(Number(order) > 0)}>Review order</Button>
            {!(Number(order) > 0) && <p className="text-xs text-muted-foreground">Enter an amount above 0 to review.</p>}
          </form> : <div className="space-y-3">
            <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 rounded-2xl border p-4 text-sm">
              <dt className="text-muted-foreground">Order</dt><dd className="text-right capitalize">{side} {symbol}</dd>
              <dt className="text-muted-foreground">Simulated price</dt><dd className="text-right">{money(price)}</dd>
              <dt className="text-muted-foreground">Amount</dt><dd className="text-right">{money(Number(order) || 0)}</dd>
              <dt className="text-muted-foreground">Simulated fee</dt><dd className="text-right">$2.50</dd>
              <dt className="font-semibold">Total</dt><dd className="text-right font-semibold">{money((Number(order) || 0) + 2.5)}</dd>
            </dl>
            <p className="text-sm">{side === 'buy' ? 'Buy' : 'Sell'} {symbol} at simulated {money(price)} · simulated fee $2.50 · total {money((Number(order) || 0) + 2.5)}</p>
            <Planned reason="Trading stays disabled: practice only" className="w-full">Execute trade — disabled</Planned>
            <Button type="button" variant="outline" className="min-h-11 w-full" onClick={() => setReview(false)}>Edit the ticket</Button>
          </div>}
        </Section>
      </div>
      <Section emoji="🕰️" title="History" hint="Practice orders you send would show here.">
        <EmptyState emoji="🧾" title="No practice orders yet">Trading stays disabled, so no order has been sent or recorded.</EmptyState>
      </Section>
      <Fold emoji="🔔" title="Price alerts" summary="Alerts watch the simulated price while this page is open. Kept on this device." count={alerts.length}>
        {!settings.priceAlerts && <p className="text-sm">Price alerts are off. <Link className="underline" to="/settings?tab=notifications">Turn them on in Settings</Link>.</p>}
        <form className="grid gap-2 sm:grid-cols-4" onSubmit={e => { e.preventDefault(); addAlert(); }}>
          <select aria-label="Alert asset" className={select} value={symbol} onChange={e => setSymbol(e.target.value)}>{assets.map(a => <option key={a.symbol}>{a.symbol}</option>)}</select>
          <select aria-label="Alert direction" className={select} value={direction} onChange={e => setDirection(e.target.value as Alert['direction'])}><option value="above">goes above</option><option value="below">goes below</option></select>
          <Input aria-label="Alert price in USD" type="number" inputMode="decimal" min="0" step="any" placeholder={String(price)} value={target} onChange={e => setTarget(e.target.value)} className="h-11"/>
          <Button className="h-11" disabled={!(Number(target) > 0)}>Create alert</Button>
        </form>
        {!(Number(target) > 0) && <p className="text-xs text-muted-foreground">Enter a price above 0 to create an alert.</p>}
        {alerts.length ? <ul className="space-y-2">{alerts.map(a => <Row key={a.id} title={`${a.symbol} ${a.direction} ${money(a.price)}`} end={<Button size="sm" variant="ghost" onClick={() => keep(alerts.filter(x => x.id !== a.id))}>Remove</Button>}/>)}</ul> : <EmptyState emoji="🔕" title="No alerts yet"/>}
      </Fold>
      <Fold emoji="📊" title="Analytics" summary="Performance and risk of the made-up portfolio. Demo data · not yours.">
        <div className="h-56 w-full min-w-0">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={portfolio}><CartesianGrid strokeDasharray="3 3" opacity={0.2}/><XAxis dataKey="symbol"/><YAxis width={48}/><Tooltip/><Bar dataKey="value" fill="var(--pg-accent)" isAnimationActive={false}/></BarChart>
          </ResponsiveContainer>
        </div>
        <ul className="space-y-2"><Row title="Portfolio volatility" end="Medium"/><Row title="Diversification score" end="Good"/><Row title="Risk / reward ratio" end="1 : 2.4"/></ul>
      </Fold>
      <Fold emoji="🧮" title="Test budget check" summary="Simulated funded budget: 1,000 base units · reserved: 200 · settled: 300">
        <label className="block max-w-sm text-sm">Requested base units<Input className="mt-1 min-h-11" inputMode="numeric" value={amount} onChange={e => setAmount(e.target.value)}/></label>
        <Button className="min-h-11" onClick={() => { try { setNote(canReserve('1000', '200', '300', amount) ? 'Simulation: fits available budget. No funds reserved.' : 'Simulation: exceeds available budget or is zero.'); } catch { setNote('Enter a nonnegative integer amount.'); } }}>Check simulated budget</Button>
        <p role="status">{note}</p>
      </Fold>
      <p className="text-sm text-muted-foreground">Made-up BTC, ETH and ADA prices, holdings and alerts. Practice only: nothing here is a real price or trade, and trading stays disabled.</p>
      <Button asChild variant="outline" className="min-h-11"><Link to="/wallet">Back to your wallet</Link></Button>
    </Page>
  );
}
