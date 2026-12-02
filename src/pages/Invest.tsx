
import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Badge } from '../components/ui/badge';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, BarChart, Bar, AreaChart, Area } from 'recharts';
import { PageHeader } from '../components/PageHeader';
import { Button } from '../components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../components/ui/tabs';
import { Input } from '../components/ui/input';
import { TrendingUp, TrendingDown, DollarSign, Activity, AlertTriangle } from 'lucide-react';

export default function Invest() {
  const [selectedAsset, setSelectedAsset] = useState('BTC');
  const [priceData, setPriceData] = useState<{time:string;price:number;volume:number;high:number;low:number}[]>([]);
  const [livePrice, setLivePrice] = useState<number>(0);
  const [priceChange, setPriceChange] = useState<number>(0);
  const [orderType, setOrderType] = useState<'buy' | 'sell'>('buy');
  const [orderAmount, setOrderAmount] = useState('');
  const [portfolio, setPortfolio] = useState([
    { symbol: 'BTC', amount: 0.025, value: 1155, change: 2.5 },
    { symbol: 'ETH', amount: 0.8, value: 2560, change: -1.2 },
    { symbol: 'ADA', amount: 450, value: 562, change: 4.8 },
  ]);

  // Simulate real-time price data
  useEffect(() => {
    const generatePriceData = () => {
      const data = [];
      let price = 46000;
      for (let i = 0; i < 24; i++) {
        const change = (Math.random() - 0.5) * 2000;
        price += change;
        data.push({
          time: `${i}:00`,
          price: Math.round(price),
          volume: Math.round(Math.random() * 5000 + 1000),
          high: Math.round(price + Math.random() * 500),
          low: Math.round(price - Math.random() * 500),
        });
      }
      return data;
    };

    const updatePrices = () => {
      const data = generatePriceData();
      setPriceData(data);
      const latest = data[data.length - 1];
      setLivePrice(latest.price);
      setPriceChange((latest.price - data[0].price) / data[0].price * 100);
    };

    updatePrices();
    const interval = setInterval(updatePrices, 5000);
    return () => clearInterval(interval);
  }, [selectedAsset]);

  const cryptoAssets = [
    { symbol: 'BTC', name: 'Bitcoin', price: livePrice || 46200, change: priceChange, volume: '24.5B', marketCap: '912B' },
    { symbol: 'ETH', name: 'Ethereum', price: 3200, change: -1.2, volume: '12.3B', marketCap: '384B' },
    { symbol: 'ADA', name: 'Cardano', price: 1.25, change: 4.8, volume: '1.2B', marketCap: '42B' },
    { symbol: 'SOL', name: 'Solana', price: 120, change: 3.2, volume: '2.1B', marketCap: '52B' },
  ];

  const executeTrade = () => {
    if (!orderAmount) return;
    
    const amount = parseFloat(orderAmount);
    const currentPrice = cryptoAssets.find(a => a.symbol === selectedAsset)?.price || 0;
    
    // Simulate trade execution
    console.log(`${orderType.toUpperCase()} ${amount} ${selectedAsset} at $${currentPrice}`);
    setOrderAmount('');
  };

  return (
    <div className="min-h-screen bg-background overflow-auto">
      <PageHeader />
      
      <div className="px-4 pt-24 pb-24 md:px-6 md:pt-28">
        <div className="max-w-7xl mx-auto">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="mb-8"
          >
            <h1 className="text-4xl font-bold mb-2 flex items-center gap-3">Professional Trading Platform <Badge variant="secondary">Demo Data</Badge></h1>
            <p className="text-muted-foreground">Prices and trades are simulated demo data until the v2 economy layer (Unyt)</p>
          </motion.div>

          {/* Portfolio Overview */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8">
            <Card>
              <CardContent className="p-4">
                <div className="flex items-center gap-2">
                  <DollarSign className="h-5 w-5 text-green-600" />
                  <span className="text-sm font-medium">Portfolio Value</span>
                </div>
                <div className="text-2xl font-bold">$24,327.50</div>
                <div className="text-sm text-green-600 flex items-center gap-1">
                  <TrendingUp className="h-3 w-3" />
                  +2.34% (24h)
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-4">
                <div className="flex items-center gap-2">
                  <Activity className="h-5 w-5 text-blue-600" />
                  <span className="text-sm font-medium">24h Volume</span>
                </div>
                <div className="text-2xl font-bold">$2,456</div>
                <div className="text-sm text-muted-foreground">Across 8 trades</div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-4">
                <div className="flex items-center gap-2">
                  <TrendingUp className="h-5 w-5 text-purple-600" />
                  <span className="text-sm font-medium">Best Performer</span>
                </div>
                <div className="text-2xl font-bold">ADA</div>
                <div className="text-sm text-green-600">+4.8%</div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-4">
                <div className="flex items-center gap-2">
                  <AlertTriangle className="h-5 w-5 text-orange-600" />
                  <span className="text-sm font-medium">Risk Level</span>
                </div>
                <div className="text-2xl font-bold">Medium</div>
                <div className="text-sm text-muted-foreground">Balanced portfolio</div>
              </CardContent>
            </Card>
          </div>

          <Tabs defaultValue="trading" className="space-y-6">
            <TabsList className="grid w-full grid-cols-4">
              <TabsTrigger value="trading">Live Trading</TabsTrigger>
              <TabsTrigger value="portfolio">Portfolio</TabsTrigger>
              <TabsTrigger value="analytics">Analytics</TabsTrigger>
              <TabsTrigger value="alerts">Alerts</TabsTrigger>
            </TabsList>

            <TabsContent value="trading" className="space-y-6">
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                {/* Advanced Chart */}
                <Card className="lg:col-span-2">
                  <CardHeader className="flex flex-row items-center justify-between">
                    <div>
                      <CardTitle className="flex items-center gap-2">
                        {selectedAsset}/USD 
                        <span className={`text-sm ${priceChange >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                          {priceChange >= 0 ? '+' : ''}{priceChange.toFixed(2)}%
                        </span>
                      </CardTitle>
                      <div className="text-2xl font-bold">${livePrice.toLocaleString()}</div>
                    </div>
                    <div className="flex gap-2">
                      <Button size="sm" variant="outline">1H</Button>
                      <Button size="sm" variant="outline">24H</Button>
                      <Button size="sm" variant="default">7D</Button>
                      <Button size="sm" variant="outline">1M</Button>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <ResponsiveContainer width="100%" height={400}>
                      <AreaChart data={priceData}>
                        <CartesianGrid strokeDasharray="3 3" opacity={0.3} />
                        <XAxis dataKey="time" />
                        <YAxis domain={['dataMin - 1000', 'dataMax + 1000']} />
                        <Tooltip 
                          formatter={(value) => [`$${value.toLocaleString()}`, 'Price']}
                          labelFormatter={(label) => `Time: ${label}`}
                        />
                        <Area 
                          type="monotone" 
                          dataKey="price" 
                          stroke="#D8B36A" 
                          strokeWidth={2}
                          fill="url(#colorGradient)"
                        />
                        <defs>
                          <linearGradient id="colorGradient" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor="#D8B36A" stopOpacity={0.3}/>
                            <stop offset="95%" stopColor="#D8B36A" stopOpacity={0}/>
                          </linearGradient>
                        </defs>
                      </AreaChart>
                    </ResponsiveContainer>
                  </CardContent>
                </Card>

                {/* Advanced Trading Panel */}
                <Card>
                  <CardHeader>
                    <CardTitle>Quick Trade</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="grid grid-cols-2 gap-2">
                      <Button 
                        variant={orderType === 'buy' ? 'default' : 'outline'}
                        onClick={() => setOrderType('buy')}
                        className="bg-green-600 hover:bg-green-700 text-white"
                      >
                        Buy
                      </Button>
                      <Button 
                        variant={orderType === 'sell' ? 'default' : 'outline'}
                        onClick={() => setOrderType('sell')}
                        className="bg-red-600 hover:bg-red-700 text-white"
                      >
                        Sell
                      </Button>
                    </div>

                    <div className="space-y-3">
                      <div>
                        <label className="text-sm font-medium">Amount (USD)</label>
                        <Input 
                          value={orderAmount}
                          onChange={(e) => setOrderAmount(e.target.value)}
                          placeholder="0.00"
                          type="number"
                        />
                      </div>

                      <div>
                        <label className="text-sm font-medium">Order Type</label>
                        <select className="w-full mt-1 p-2 border rounded">
                          <option>Market Order</option>
                          <option>Limit Order</option>
                          <option>Stop Loss</option>
                        </select>
                      </div>

                      <Button onClick={executeTrade} className="w-full">
                        Execute {orderType.toUpperCase()} Order
                      </Button>
                    </div>

                    <div className="pt-4 border-t">
                      <div className="text-sm space-y-1">
                        <div className="flex justify-between">
                          <span>Current Price:</span>
                          <span>${livePrice.toLocaleString()}</span>
                        </div>
                        <div className="flex justify-between">
                          <span>Estimated Fee:</span>
                          <span>$2.50</span>
                        </div>
                        <div className="flex justify-between font-medium">
                          <span>Total:</span>
                          <span>${(parseFloat(orderAmount) || 0) + 2.5}</span>
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </div>

              {/* Market Overview */}
              <Card>
                <CardHeader>
                  <CardTitle>Live Market Data</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                    {cryptoAssets.map((asset) => (
                      <motion.div
                        key={asset.symbol}
                        className={`p-4 border rounded-lg cursor-pointer transition-all ${
                          selectedAsset === asset.symbol ? 'ring-2 ring-primary' : 'hover:shadow-md'
                        }`}
                        onClick={() => setSelectedAsset(asset.symbol)}
                        whileHover={{ scale: 1.02 }}
                      >
                        <div className="flex justify-between items-start mb-2">
                          <div>
                            <h3 className="font-semibold">{asset.symbol}</h3>
                            <p className="text-xs text-muted-foreground">{asset.name}</p>
                          </div>
                          <div className={`flex items-center gap-1 text-sm ${
                            asset.change > 0 ? 'text-green-600' : 'text-red-600'
                          }`}>
                            {asset.change > 0 ? <TrendingUp className="h-3 w-3" /> : <TrendingDown className="h-3 w-3" />}
                            {asset.change > 0 ? '+' : ''}{asset.change}%
                          </div>
                        </div>
                        <div className="space-y-1">
                          <div className="text-lg font-bold">${asset.price.toLocaleString()}</div>
                          <div className="text-xs text-muted-foreground">Vol: {asset.volume}</div>
                          <div className="text-xs text-muted-foreground">Cap: ${asset.marketCap}</div>
                        </div>
                      </motion.div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="portfolio" className="space-y-6">
              <Card>
                <CardHeader>
                  <CardTitle>My Holdings</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    {portfolio.map((holding) => (
                      <div key={holding.symbol} className="flex items-center justify-between p-4 border rounded-lg">
                        <div className="flex items-center gap-4">
                          <div className="w-10 h-10 bg-gradient-to-r from-primary to-primary/60 rounded-full flex items-center justify-center text-white font-bold">
                            {holding.symbol[0]}
                          </div>
                          <div>
                            <h3 className="font-semibold">{holding.symbol}</h3>
                            <p className="text-sm text-muted-foreground">{holding.amount} {holding.symbol}</p>
                          </div>
                        </div>
                        <div className="text-right">
                          <div className="font-semibold">${holding.value.toLocaleString()}</div>
                          <div className={`text-sm ${holding.change > 0 ? 'text-green-600' : 'text-red-600'}`}>
                            {holding.change > 0 ? '+' : ''}{holding.change}%
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="analytics" className="space-y-6">
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <Card>
                  <CardHeader>
                    <CardTitle>Performance Analytics</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <ResponsiveContainer width="100%" height={300}>
                      <BarChart data={portfolio}>
                        <CartesianGrid strokeDasharray="3 3" />
                        <XAxis dataKey="symbol" />
                        <YAxis />
                        <Tooltip />
                        <Bar dataKey="value" fill="#D8B36A" />
                      </BarChart>
                    </ResponsiveContainer>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle>Risk Assessment</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="flex justify-between items-center">
                      <span>Portfolio Volatility</span>
                      <span className="font-semibold">Medium</span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span>Diversification Score</span>
                      <span className="font-semibold text-green-600">Good</span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span>Risk/Reward Ratio</span>
                      <span className="font-semibold">1:2.4</span>
                    </div>
                  </CardContent>
                </Card>
              </div>
            </TabsContent>

            <TabsContent value="alerts" className="space-y-6">
              <Card>
                <CardHeader>
                  <CardTitle>Price Alerts</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-center py-8">
                    <p className="text-muted-foreground mb-4">Set up price alerts for your favorite assets</p>
                    <Button>Create Alert</Button>
                  </div>
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>
        </div>
      </div>
    </div>
  );
}
