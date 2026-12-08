export type WalletStatus = 'idle' | 'connecting' | 'connected' | 'error'

export type EthereumRequest = {
  method: string
  params?: unknown[] | Record<string, unknown>
}

export type EthereumProvider = {
  request: (request: EthereumRequest) => Promise<unknown>
  isMetaMask?: boolean
  isBraveWallet?: boolean
  isCoinbaseWallet?: boolean
  isPhantom?: boolean
  isRabby?: boolean
  isTrust?: boolean
  isOkxWallet?: boolean
  isTokenPocket?: boolean
  providers?: EthereumProvider[]
}

export type WalletContextValue = {
  address: string | null
  status: WalletStatus
  error: string | null
  connectWallet: () => Promise<string | null>
  cancelWalletConnection: () => void
  disconnectWallet: () => void
  clearWalletError: () => void
}
