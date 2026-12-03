
import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { PageHeader } from '../components/PageHeader';
import { Button } from '../components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../components/ui/tabs';
import { Input } from '../components/ui/input';
import { Badge } from '../components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../components/ui/select';
import { Wallet as WalletIcon, Send, ArrowDownLeft, ExternalLink, Copy, Shield, Zap, Search, Plus, Filter, Grid, List, TrendingUp, Eye, Edit, Trash2, MapPin, ChevronDown, Menu } from 'lucide-react';
import { useIsMobile } from '../hooks/use-mobile';

export default function Wallet() {
  const [selectedAccount, setSelectedAccount] = useState('main');
  const [isConnected, setIsConnected] = useState(false);
  const [walletAddress, setWalletAddress] = useState('');
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedDigitalAssetTab, setSelectedDigitalAssetTab] = useState('nfts');
  const isMobile = useIsMobile();

  // ... keep existing code (accounts, tokens, transactions, etc arrays)
  const accounts = [
    { id: 'main', name: 'Main Wallet', balance: 12540.32, currency: 'USD', type: 'multi-chain' },
    { id: 'ethereum', name: 'Ethereum', balance: 2.45, currency: 'ETH', type: 'blockchain' },
    { id: 'bitcoin', name: 'Bitcoin', balance: 0.052, currency: 'BTC', type: 'blockchain' },
    { id: 'polygon', name: 'Polygon', balance: 450.8, currency: 'MATIC', type: 'blockchain' },
  ];

  const tokens = [
    { symbol: 'ETH', name: 'Ethereum', amount: 2.45, value: 7840, change: 2.1, network: 'Ethereum' },
    { symbol: 'BTC', name: 'Bitcoin', amount: 0.052, value: 2080, change: -0.8, network: 'Bitcoin' },
    { symbol: 'MATIC', name: 'Polygon', amount: 450.8, value: 360, change: 5.2, network: 'Polygon' },
    { symbol: 'USDC', name: 'USD Coin', amount: 5000, value: 5000, change: 0.0, network: 'Ethereum' },
    { symbol: 'LINK', name: 'Chainlink', amount: 125.5, value: 1630, change: 3.4, network: 'Ethereum' },
  ];

  const transactions = [
    { id: '1', type: 'receive', amount: '+0.05 BTC', value: '+$2,100', time: '2 hours ago', status: 'confirmed' },
    { id: '2', type: 'send', amount: '-150 MATIC', value: '-$120', time: '1 day ago', status: 'confirmed' },
    { id: '3', type: 'swap', amount: 'ETH → USDC', value: '$1,600', time: '3 days ago', status: 'confirmed' },
    { id: '4', type: 'receive', amount: '+500 USDC', value: '+$500', time: '1 week ago', status: 'confirmed' },
  ];

  const nftAssets = [
    { id: '1', name: 'Cosmic Explorer #1234', type: 'Avatar', value: 2.5, currency: 'ETH', image: '/api/placeholder/200/200', rarity: 'Legendary' },
    { id: '2', name: 'Virtual Land Plot #567', type: 'Real Estate', value: 1.8, currency: 'ETH', image: '/api/placeholder/200/200', rarity: 'Epic' },
    { id: '3', name: 'AI Assistant Core', type: 'Utility', value: 0.5, currency: 'ETH', image: '/api/placeholder/200/200', rarity: 'Rare' },
    { id: '4', name: 'Playground Key #89', type: 'Access', value: 0.2, currency: 'ETH', image: '/api/placeholder/200/200', rarity: 'Common' },
  ];

  const gameAssets = [
    { id: '1', name: 'Legendary Sword', type: 'Weapon', game: 'Fantasy Quest', level: 85, image: '/api/placeholder/150/150' },
    { id: '2', name: 'Dragon Mount', type: 'Mount', game: 'Sky Realm', level: 92, image: '/api/placeholder/150/150' },
    { id: '3', name: 'Magic Staff', type: 'Weapon', game: 'Wizard Wars', level: 78, image: '/api/placeholder/150/150' },
  ];

  const digitalAssets = [
    { id: '1', name: 'AI Model - GPT Fine-tune', type: 'AI Model', size: '2.3 GB', created: '2024-01-15' },
    { id: '2', name: 'Project Template Pack', type: 'Template', size: '145 MB', created: '2024-01-10' },
    { id: '3', name: 'Custom Voice Model', type: 'Voice AI', size: '500 MB', created: '2024-01-08' },
    { id: '4', name: '3D World Environment', type: '3D Asset', size: '1.8 GB', created: '2024-01-05' },
  ];

  const investments = [
    { id: '1', name: 'Virtual Real Estate Fund', type: 'REITs', value: 15000, change: 5.2, shares: 150 },
    { id: '2', name: 'Gaming Token Portfolio', type: 'Crypto Fund', value: 8500, change: -2.1, shares: 85 },
    { id: '3', name: 'AI Startup Equity', type: 'Equity', value: 25000, change: 12.8, shares: 50 },
    { id: '4', name: 'Physical Land Plot - Sulphur Mountain', type: 'Real Estate', value: 45000, change: 3.2, shares: 1, location: 'Sulphur Mountain Project' },
  ];

  const createdWorlds = [
    { id: '1', name: 'Cyberpunk City 2087', visitors: 1250, rating: 4.8, published: '2024-01-20' },
    { id: '2', name: 'Peaceful Garden Retreat', visitors: 856, rating: 4.9, published: '2024-01-18' },
    { id: '3', name: 'Space Station Alpha', visitors: 2100, rating: 4.7, published: '2024-01-15' },
  ];

  const digitalAssetTabs = [
    { value: 'nfts', label: 'NFTs' },
    { value: 'gaming', label: 'Gaming' },
    { value: 'digital', label: 'Digital Files' },
    { value: 'investments', label: 'Investments' },
    { value: 'worlds', label: 'My Worlds' },
    { value: 'create', label: 'Create' },
  ];

  const currentDigitalAssetTab = digitalAssetTabs.find(tab => tab.value === selectedDigitalAssetTab) || digitalAssetTabs[0];

  // ... keep existing code (all the functions like connectWallet, copyAddress, getRarityColor)
  const connectWallet = async () => {
    const ethereum = (window as Window & {ethereum?: {request: (args: {method:string}) => Promise<string[]>}}).ethereum;
    if (ethereum) {
      try {
        // Real MetaMask connection (v1 fix: was a hardcoded fake address)
        const accounts: string[] = await ethereum.request({
          method: 'eth_requestAccounts',
        });
        if (accounts && accounts.length > 0) {
          setWalletAddress(accounts[0]);
          setIsConnected(true);
        }
      } catch (error) {
        console.error('Failed to connect wallet:', error);
      }
    } else {
      alert('MetaMask not detected. Please install MetaMask to continue.');
    }
  };

  const copyAddress = () => {
    navigator.clipboard.writeText(walletAddress);
  };

  const getRarityColor = (rarity: string) => {
    switch (rarity.toLowerCase()) {
      case 'legendary': return 'bg-yellow-500';
      case 'epic': return 'bg-purple-500';
      case 'rare': return 'bg-blue-500';
      default: return 'bg-gray-500';
    }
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
            <h1 className="text-4xl font-bold mb-2 flex items-center gap-3">
              <WalletIcon className="h-10 w-10" />
              Multi-Chain Wallet & Digital Assets
              <Badge variant="secondary">Demo Data</Badge>
            </h1>
            <p className="text-muted-foreground">Balances, assets, and transactions below are demo data until the v2 economy layer. Manage your digital assets and cryptocurrencies across multiple blockchains</p>
          </motion.div>

          {/* Portfolio Summary - Same for both mobile and desktop */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8">
            <Card>
              <CardContent className="p-4">
                <div className="text-2xl font-bold">$93,500</div>
                <div className="text-sm text-green-600 flex items-center gap-1">
                  <TrendingUp className="h-3 w-3" />
                  +8.2%
                </div>
                <div className="text-xs text-muted-foreground">Total Portfolio</div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-4">
                <div className="text-2xl font-bold">128</div>
                <div className="text-sm text-muted-foreground">Total Assets</div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-4">
                <div className="text-2xl font-bold">23</div>
                <div className="text-sm text-muted-foreground">NFTs Owned</div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-4">
                <div className="text-2xl font-bold">12</div>
                <div className="text-sm text-muted-foreground">Worlds Created</div>
              </CardContent>
            </Card>
          </div>

          {/* Connection Status - Same for both mobile and desktop */}
          <Card className="mb-8">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-4">
                  <div className={`w-4 h-4 rounded-full ${isConnected ? 'bg-green-500' : 'bg-gray-400'}`} />
                  <div>
                    <h3 className="font-semibold">
                      {isConnected ? 'Wallet Connected' : 'Connect Your Wallet'}
                    </h3>
                    {isConnected && walletAddress && (
                      <div className="flex items-center gap-2 mt-1">
                        <span className="text-sm text-muted-foreground font-mono">
                          {walletAddress.slice(0, 6)}...{walletAddress.slice(-4)}
                        </span>
                        <Button size="sm" variant="ghost" onClick={copyAddress}>
                          <Copy className="h-3 w-3" />
                        </Button>
                      </div>
                    )}
                  </div>
                </div>
                {!isConnected && (
                  <Button onClick={connectWallet} className="flex items-center gap-2">
                    <WalletIcon className="h-4 w-4" />
                    Connect MetaMask
                  </Button>
                )}
              </div>
            </CardContent>
          </Card>

          {/* Cryptocurrency Portfolio Section - Same for both mobile and desktop */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 mb-8">
            <Card className="lg:col-span-2">
              <CardHeader>
                <CardTitle>Cryptocurrency Portfolio</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
                  {accounts.map((account) => (
                    <motion.div
                      key={account.id}
                      className={`p-4 border rounded-lg cursor-pointer transition-all ${
                        selectedAccount === account.id ? 'ring-2 ring-primary bg-primary/5' : 'hover:shadow-md'
                      }`}
                      onClick={() => setSelectedAccount(account.id)}
                      whileHover={{ scale: 1.02 }}
                    >
                      <div className="flex items-center justify-between mb-2">
                        <h3 className="font-semibold">{account.name}</h3>
                        <Badge variant="secondary">{account.type}</Badge>
                      </div>
                      <p className="text-2xl font-bold">
                        {account.balance} {account.currency}
                      </p>
                    </motion.div>
                  ))}
                </div>

                <Tabs defaultValue="tokens" className="w-full">
                  <TabsList className="grid w-full grid-cols-3">
                    <TabsTrigger value="tokens">Tokens</TabsTrigger>
                    <TabsTrigger value="transactions">Transactions</TabsTrigger>
                    <TabsTrigger value="defi">DeFi</TabsTrigger>
                  </TabsList>

                  <TabsContent value="tokens" className="space-y-4">
                    {tokens.map((token) => (
                      <div key={token.symbol} className="flex items-center justify-between p-4 border rounded-lg hover:bg-accent/50 transition-colors">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 bg-gradient-to-r from-primary to-primary/60 rounded-full flex items-center justify-center text-white text-2xl font-bold">
                            {token.symbol[0]}
                          </div>
                          <div>
                            <h3 className="font-semibold">{token.name}</h3>
                            <div className="flex items-center gap-2">
                              <p className="text-sm text-muted-foreground">{token.amount} {token.symbol}</p>
                              <Badge variant="outline" className="text-xs">{token.network}</Badge>
                            </div>
                          </div>
                        </div>
                        <div className="text-right">
                          <p className="font-semibold">${token.value.toLocaleString()}</p>
                          <p className={`text-sm ${token.change > 0 ? 'text-green-600' : token.change < 0 ? 'text-red-600' : 'text-muted-foreground'}`}>
                            {token.change > 0 ? '+' : ''}{token.change}%
                          </p>
                        </div>
                      </div>
                    ))}
                  </TabsContent>

                  <TabsContent value="transactions" className="space-y-4">
                    {transactions.map((tx) => (
                      <div key={tx.id} className="flex items-center justify-between p-4 border rounded-lg">
                        <div className="flex items-center gap-3">
                          <div className={`w-8 h-8 rounded-full flex items-center justify-center ${
                            tx.type === 'receive' ? 'bg-green-100 text-green-600' :
                            tx.type === 'send' ? 'bg-red-100 text-red-600' :
                            'bg-blue-100 text-blue-600'
                          }`}>
                            {tx.type === 'receive' ? <ArrowDownLeft className="h-4 w-4" /> :
                             tx.type === 'send' ? <Send className="h-4 w-4" /> :
                             <Zap className="h-4 w-4" />}
                          </div>
                          <div>
                            <p className="font-medium capitalize">{tx.type}</p>
                            <p className="text-sm text-muted-foreground">{tx.time}</p>
                          </div>
                        </div>
                        <div className="text-right">
                          <p className="font-semibold">{tx.amount}</p>
                          <p className="text-sm text-muted-foreground">{tx.value}</p>
                        </div>
                      </div>
                    ))}
                  </TabsContent>

                  <TabsContent value="defi" className="space-y-4">
                    <div className="text-center py-8">
                      <p className="text-muted-foreground mb-4">DeFi integration coming soon</p>
                      <Button variant="outline">Explore DeFi Protocols</Button>
                    </div>
                  </TabsContent>
                </Tabs>
              </CardContent>
            </Card>

            {/* Quick Actions and Security - Same for both mobile and desktop */}
            <div className="space-y-6">
              <Card>
                <CardHeader>
                  <CardTitle>Quick Actions</CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  <Button className="w-full justify-start" size="lg">
                    <Send className="mr-2 h-4 w-4" />
                    Send Crypto
                  </Button>
                  <Button variant="outline" className="w-full justify-start" size="lg">
                    <ArrowDownLeft className="mr-2 h-4 w-4" />
                    Receive Crypto
                  </Button>
                  <Button variant="outline" className="w-full justify-start" size="lg">
                    <Zap className="mr-2 h-4 w-4" />
                    Swap Tokens
                  </Button>
                  <Button variant="outline" className="w-full justify-start" size="lg">
                    <ExternalLink className="mr-2 h-4 w-4" />
                    Bridge Assets
                  </Button>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Security Settings</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Shield className="h-4 w-4" />
                      <span className="text-sm">2FA Enabled</span>
                    </div>
                    <Badge variant="default">Active</Badge>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-sm">Transaction Limits</span>
                    <Button size="sm" variant="outline">Manage</Button>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-sm">Recovery Phrase</span>
                    <Button size="sm" variant="outline">Backup</Button>
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Network Status</CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-sm">Ethereum</span>
                    <div className="flex items-center gap-2">
                      <div className="w-2 h-2 bg-green-500 rounded-full" />
                      <span className="text-xs">Online</span>
                    </div>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-sm">Bitcoin</span>
                    <div className="flex items-center gap-2">
                      <div className="w-2 h-2 bg-green-500 rounded-full" />
                      <span className="text-xs">Online</span>
                    </div>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-sm">Polygon</span>
                    <div className="flex items-center gap-2">
                      <div className="w-2 h-2 bg-green-500 rounded-full" />
                      <span className="text-xs">Online</span>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>

          {/* Digital Assets Section - Mobile/Desktop responsive navigation only */}
          <div className="mb-8">
            <h2 className="text-3xl font-bold mb-6">Digital Assets Portfolio</h2>
            
            <div className="flex gap-4 mb-8">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground" size={20} />
                <Input
                  placeholder="Search your assets..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-10"
                />
              </div>
              <Button variant="outline" size="default">
                <Filter className="mr-2 h-4 w-4" />
                Filter
              </Button>
              <div className="flex border rounded-lg">
                <Button
                  variant={viewMode === 'grid' ? 'default' : 'ghost'}
                  size="sm"
                  onClick={() => setViewMode('grid')}
                >
                  <Grid className="h-4 w-4" />
                </Button>
                <Button
                  variant={viewMode === 'list' ? 'default' : 'ghost'}
                  size="sm"
                  onClick={() => setViewMode('list')}
                >
                  <List className="h-4 w-4" />
                </Button>
              </div>
            </div>

            <Tabs value={selectedDigitalAssetTab} onValueChange={setSelectedDigitalAssetTab} className="space-y-6">
              {/* Desktop Tab Navigation */}
              {!isMobile && (
                <TabsList className="grid w-full grid-cols-6">
                  {digitalAssetTabs.map((tab) => (
                    <TabsTrigger key={tab.value} value={tab.value}>
                      {tab.label}
                    </TabsTrigger>
                  ))}
                </TabsList>
              )}

              {/* Mobile Tab Navigation */}
              {isMobile && (
                <div className="mb-6">
                  <Select value={selectedDigitalAssetTab} onValueChange={setSelectedDigitalAssetTab}>
                    <SelectTrigger className="w-full">
                      <div className="flex items-center justify-between w-full">
                        <span>{currentDigitalAssetTab.label}</span>
                        <ChevronDown className="h-4 w-4" />
                      </div>
                    </SelectTrigger>
                    <SelectContent>
                      {digitalAssetTabs.map((tab) => (
                        <SelectItem key={tab.value} value={tab.value}>
                          {tab.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              )}

              {/* All Tab Contents - Same for both mobile and desktop */}
              <TabsContent value="nfts" className="space-y-6">
                <div className={viewMode === 'grid' ? 'grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6' : 'space-y-4'}>
                  {nftAssets.map((nft, index) => (
                    <motion.div
                      key={nft.id}
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: index * 0.1 }}
                    >
                      {viewMode === 'grid' ? (
                        <Card className="hover:shadow-lg transition-shadow cursor-pointer group">
                          <div className="aspect-square bg-gradient-to-br from-primary/20 to-primary/5 rounded-t-lg relative overflow-hidden">
                            <div className="absolute top-2 right-2">
                              <Badge className={`${getRarityColor(nft.rarity)} text-white`}>
                                {nft.rarity}
                              </Badge>
                            </div>
                            <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2">
                              <Button size="sm" variant="secondary">
                                <Eye className="h-4 w-4" />
                              </Button>
                              <Button size="sm" variant="secondary">
                                <Edit className="h-4 w-4" />
                              </Button>
                            </div>
                          </div>
                          <CardContent className="p-4">
                            <h3 className="font-semibold truncate">{nft.name}</h3>
                            <p className="text-sm text-muted-foreground">{nft.type}</p>
                            <div className="flex items-center justify-between mt-2">
                              <span className="font-bold">{nft.value} {nft.currency}</span>
                              <Button size="sm" variant="outline">View</Button>
                            </div>
                          </CardContent>
                        </Card>
                      ) : (
                        <Card className="hover:shadow-md transition-shadow">
                          <CardContent className="p-4">
                            <div className="flex items-center gap-4">
                              <div className="w-16 h-16 bg-gradient-to-br from-primary/20 to-primary/5 rounded-lg" />
                              <div className="flex-1">
                                <h3 className="font-semibold">{nft.name}</h3>
                                <p className="text-sm text-muted-foreground">{nft.type}</p>
                              </div>
                              <Badge className={`${getRarityColor(nft.rarity)} text-white`}>
                                {nft.rarity}
                              </Badge>
                              <div className="text-right">
                                <div className="font-bold">{nft.value} {nft.currency}</div>
                              </div>
                              <div className="flex gap-2">
                                <Button size="sm" variant="outline">
                                  <Eye className="h-4 w-4" />
                                </Button>
                                <Button size="sm" variant="outline">
                                  <Edit className="h-4 w-4" />
                                </Button>
                              </div>
                            </div>
                          </CardContent>
                        </Card>
                      )}
                    </motion.div>
                  ))}
                </div>
              </TabsContent>

              <TabsContent value="gaming" className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {gameAssets.map((asset, index) => (
                    <motion.div
                      key={asset.id}
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: index * 0.1 }}
                    >
                      <Card className="hover:shadow-lg transition-shadow">
                        <div className="aspect-video bg-gradient-to-br from-blue-500/20 to-purple-500/20 rounded-t-lg" />
                        <CardContent className="p-4">
                          <h3 className="font-semibold">{asset.name}</h3>
                          <p className="text-sm text-muted-foreground">{asset.game}</p>
                          <div className="flex items-center justify-between mt-2">
                            <Badge variant="outline">{asset.type}</Badge>
                            <span className="text-sm font-medium">Level {asset.level}</span>
                          </div>
                        </CardContent>
                      </Card>
                    </motion.div>
                  ))}
                </div>
              </TabsContent>

              <TabsContent value="digital" className="space-y-6">
                <div className="space-y-4">
                  {digitalAssets.map((asset, index) => (
                    <motion.div
                      key={asset.id}
                      initial={{ opacity: 0, x: -20 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: index * 0.1 }}
                    >
                      <Card className="hover:shadow-md transition-shadow">
                        <CardContent className="p-4">
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-4">
                              <div className="w-12 h-12 bg-gradient-to-br from-green-500/20 to-blue-500/20 rounded-lg flex items-center justify-center">
                                <span className="text-lg">📁</span>
                              </div>
                              <div>
                                <h3 className="font-semibold">{asset.name}</h3>
                                <p className="text-sm text-muted-foreground">{asset.type} • {asset.size}</p>
                              </div>
                            </div>
                            <div className="flex items-center gap-3">
                              <span className="text-sm text-muted-foreground">{asset.created}</span>
                              <div className="flex gap-2">
                                <Button size="sm" variant="outline">
                                  <Eye className="h-4 w-4" />
                                </Button>
                                <Button size="sm" variant="outline">
                                  <Trash2 className="h-4 w-4" />
                                </Button>
                              </div>
                            </div>
                          </div>
                        </CardContent>
                      </Card>
                    </motion.div>
                  ))}
                </div>
              </TabsContent>

              <TabsContent value="investments" className="space-y-6">
                <div className="space-y-4">
                  {investments.map((investment, index) => (
                    <motion.div
                      key={investment.id}
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: index * 0.1 }}
                    >
                      <Card className="hover:shadow-md transition-shadow">
                        <CardContent className="p-4">
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-4">
                              {investment.type === 'Real Estate' && investment.location && (
                                <div className="w-12 h-12 bg-gradient-to-br from-green-500/20 to-brown-500/20 rounded-lg flex items-center justify-center">
                                  <MapPin className="h-6 w-6 text-green-600" />
                                </div>
                              )}
                              <div>
                                <h3 className="font-semibold">{investment.name}</h3>
                                <p className="text-sm text-muted-foreground">
                                  {investment.type} • {investment.shares} {investment.shares === 1 ? 'plot' : 'shares'}
                                  {investment.location && (
                                    <span className="block text-xs text-green-600 mt-1">
                                      📍 {investment.location}
                                    </span>
                                  )}
                                </p>
                              </div>
                            </div>
                            <div className="text-right">
                              <div className="text-xl font-bold">${investment.value.toLocaleString()}</div>
                              <div className={`text-sm flex items-center gap-1 ${
                                investment.change > 0 ? 'text-green-600' : 'text-red-600'
                              }`}>
                                <TrendingUp className="h-3 w-3" />
                                {investment.change > 0 ? '+' : ''}{investment.change}%
                              </div>
                            </div>
                          </div>
                        </CardContent>
                      </Card>
                    </motion.div>
                  ))}
                </div>
              </TabsContent>

              <TabsContent value="worlds" className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {createdWorlds.map((world, index) => (
                    <motion.div
                      key={world.id}
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: index * 0.1 }}
                    >
                      <Card className="hover:shadow-lg transition-shadow">
                        <div className="aspect-video bg-gradient-to-br from-purple-500/20 to-pink-500/20 rounded-t-lg" />
                        <CardContent className="p-4">
                          <h3 className="font-semibold">{world.name}</h3>
                          <div className="flex items-center justify-between mt-2 text-sm text-muted-foreground">
                            <span>{world.visitors} visitors</span>
                            <span>⭐ {world.rating}</span>
                          </div>
                          <p className="text-xs text-muted-foreground mt-1">Published {world.published}</p>
                          <Button className="w-full mt-3" size="sm">Manage World</Button>
                        </CardContent>
                      </Card>
                    </motion.div>
                  ))}
                </div>
              </TabsContent>

              <TabsContent value="create" className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  <Card className="border-dashed border-2 hover:border-primary/50 transition-colors cursor-pointer">
                    <CardContent className="p-8 text-center">
                      <Plus className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
                      <h3 className="font-semibold mb-2">Create NFT</h3>
                      <p className="text-sm text-muted-foreground">Mint your digital artwork</p>
                    </CardContent>
                  </Card>

                  <Card className="border-dashed border-2 hover:border-primary/50 transition-colors cursor-pointer">
                    <CardContent className="p-8 text-center">
                      <Plus className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
                      <h3 className="font-semibold mb-2">Build World</h3>
                      <p className="text-sm text-muted-foreground">Create immersive experiences</p>
                    </CardContent>
                  </Card>

                  <Card className="border-dashed border-2 hover:border-primary/50 transition-colors cursor-pointer">
                    <CardContent className="p-8 text-center">
                      <Plus className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
                      <h3 className="font-semibold mb-2">Generate AI Asset</h3>
                      <p className="text-sm text-muted-foreground">AI-powered creation tools</p>
                    </CardContent>
                  </Card>
                </div>
              </TabsContent>
            </Tabs>
          </div>
        </div>
      </div>
    </div>
  );
}
