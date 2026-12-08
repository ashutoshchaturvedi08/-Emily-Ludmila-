'use client'

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react'
import {
  METAMASK_NOT_INSTALLED_ERROR,
  NO_WALLET_ACCOUNT_ERROR,
  WALLET_CONNECT_FAILED_ERROR,
  WALLET_REJECTED_ERROR,
  WALLET_REQUEST_PENDING_ERROR,
  WALLET_TIMEOUT_ERROR,
} from '@/lib/wallet/constants'
import type { EthereumProvider, WalletContextValue, WalletStatus } from '@/types/wallet'

const WALLET_CONNECT_TIMEOUT_MS = 20_000

const WalletContext = createContext<WalletContextValue | null>(null)

type EthereumWindow = Window & {
  ethereum?: EthereumProvider
}

type EIP6963ProviderInfo = {
  uuid?: string
  name?: string
  icon?: string
  rdns?: string
}

type EIP6963AnnounceProviderEvent = Event & {
  detail?: {
    info?: EIP6963ProviderInfo
    provider?: EthereumProvider
  }
}

type WalletProviderProps = {
  children: React.ReactNode
}

function isEip6963MetaMask(info?: EIP6963ProviderInfo) {
  if (!info) {
    return false
  }

  return (
    info.rdns === 'io.metamask' ||
    info.rdns === 'io.metamask.flask' ||
    info.rdns === 'io.metamask.mmi' ||
    info.name?.toLowerCase() === 'metamask'
  )
}

function isOtherWalletFlagged(provider: EthereumProvider) {
  return Boolean(
    provider.isBraveWallet ||
      provider.isCoinbaseWallet ||
      provider.isPhantom ||
      provider.isRabby ||
      provider.isTrust ||
      provider.isOkxWallet ||
      provider.isTokenPocket,
  )
}

function getInjectedMetaMaskProvider(): EthereumProvider | undefined {
  if (typeof window === 'undefined') {
    return undefined
  }

  const ethereum = (window as EthereumWindow).ethereum
  if (!ethereum) {
    return undefined
  }

  if (Array.isArray(ethereum.providers) && ethereum.providers.length > 0) {
    return (
      ethereum.providers.find(
        (provider) => provider.isMetaMask && !isOtherWalletFlagged(provider),
      ) ?? ethereum.providers.find((provider) => provider.isMetaMask)
    )
  }

  if (ethereum.isMetaMask === false || (!ethereum.isMetaMask && isOtherWalletFlagged(ethereum))) {
    return undefined
  }

  if (typeof ethereum.request !== 'function') {
    return undefined
  }

  return ethereum
}

function getWalletErrorMessage(error: unknown) {
  if (error instanceof Error && error.message === 'WALLET_TIMEOUT') {
    return WALLET_TIMEOUT_ERROR
  }

  if (typeof error === 'object' && error !== null && 'code' in error) {
    if (error.code === 4001) {
      return WALLET_REJECTED_ERROR
    }

    if (error.code === -32002) {
      return WALLET_REQUEST_PENDING_ERROR
    }
  }

  return WALLET_CONNECT_FAILED_ERROR
}

function getFirstAccount(accounts: unknown) {
  if (!Array.isArray(accounts)) {
    return null
  }

  const [firstAccount] = accounts

  if (typeof firstAccount !== 'string' || firstAccount.length === 0) {
    return null
  }

  return firstAccount
}

export function WalletProvider({ children }: WalletProviderProps) {
  const [address, setAddress] = useState<string | null>(null)
  const [status, setStatus] = useState<WalletStatus>('idle')
  const [error, setError] = useState<string | null>(null)
  const metaMaskProviderRef = useRef<EthereumProvider | null>(null)
  const connectionAttemptRef = useRef(0)

  useEffect(() => {
    if (typeof window === 'undefined') {
      return
    }

    function handleAnnounceProvider(event: Event) {
      const { detail } = event as EIP6963AnnounceProviderEvent
      if (detail?.provider && isEip6963MetaMask(detail.info)) {
        metaMaskProviderRef.current = detail.provider
      }
    }

    window.addEventListener('eip6963:announceProvider', handleAnnounceProvider)
    window.dispatchEvent(new Event('eip6963:requestProvider'))

    return () => {
      window.removeEventListener('eip6963:announceProvider', handleAnnounceProvider)
    }
  }, [])

  const connectWallet = useCallback(async (): Promise<string | null> => {
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new Event('eip6963:requestProvider'))
    }

    const ethereum = metaMaskProviderRef.current ?? getInjectedMetaMaskProvider()

    if (!ethereum) {
      setStatus('error')
      setError(METAMASK_NOT_INSTALLED_ERROR)
      return null
    }

    const attemptId = ++connectionAttemptRef.current
    setStatus('connecting')
    setError(null)

    let timeoutId: ReturnType<typeof setTimeout> | undefined

    try {
      const requestPromise = ethereum.request({ method: 'eth_requestAccounts' })
      void requestPromise.catch(() => {})

      const timeoutPromise = new Promise<never>((_, reject) => {
        timeoutId = setTimeout(() => {
          reject(new Error('WALLET_TIMEOUT'))
        }, WALLET_CONNECT_TIMEOUT_MS)
      })

      const accounts = await Promise.race([requestPromise, timeoutPromise])

      if (connectionAttemptRef.current !== attemptId) {
        return null
      }

      const account = getFirstAccount(accounts)

      if (!account) {
        setAddress(null)
        setStatus('error')
        setError(NO_WALLET_ACCOUNT_ERROR)
        return null
      }

      setAddress(account)
      setStatus('connected')
      return account
    } catch (requestError) {
      if (connectionAttemptRef.current !== attemptId) {
        return null
      }

      setAddress(null)
      setStatus('error')
      setError(getWalletErrorMessage(requestError))
      return null
    } finally {
      if (timeoutId !== undefined) {
        clearTimeout(timeoutId)
      }
    }
  }, [])

  const cancelWalletConnection = useCallback(() => {
    connectionAttemptRef.current += 1
    setError(null)
    setStatus((currentStatus) => {
      if (currentStatus === 'connecting') {
        return address ? 'connected' : 'idle'
      }
      return currentStatus
    })
  }, [address])

  const disconnectWallet = useCallback(() => {
    connectionAttemptRef.current += 1
    setAddress(null)
    setStatus('idle')
    setError(null)
  }, [])

  const clearWalletError = useCallback(() => {
    setError(null)

    if (!address) {
      setStatus('idle')
    }
  }, [address])

  const value = useMemo(
    () => ({
      address,
      status,
      error,
      connectWallet,
      cancelWalletConnection,
      disconnectWallet,
      clearWalletError,
    }),
    [
      address,
      cancelWalletConnection,
      clearWalletError,
      connectWallet,
      disconnectWallet,
      error,
      status,
    ],
  )

  return <WalletContext.Provider value={value}>{children}</WalletContext.Provider>
}

export function useWallet() {
  const context = useContext(WalletContext)

  if (!context) {
    throw new Error('useWallet must be used within WalletProvider')
  }

  return context
}
