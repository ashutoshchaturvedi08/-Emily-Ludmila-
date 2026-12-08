'use client'

import { useEffect } from 'react'
import { METAMASK_NOT_INSTALLED_ERROR, WALLET_REJECTED_ERROR } from '@/lib/wallet/constants'
import { useToast } from '@/providers/toast-provider'
import { useWallet } from '@/providers/wallet-provider'

export function useWalletFeedback(active = true) {
  const { clearWalletError, error } = useWallet()
  const { showToast } = useToast()

  const isMetaMaskMissing = active && error === METAMASK_NOT_INSTALLED_ERROR
  const isWalletRejected = active && error === WALLET_REJECTED_ERROR
  const inlineError = active && error && !isMetaMaskMissing && !isWalletRejected ? error : null

  useEffect(() => {
    if (!isWalletRejected) {
      return
    }

    showToast({
      title: 'Wallet connection cancelled',
      description: 'No wallet was connected.',
      severity: 'error',
      role: 'status',
    })
    clearWalletError()
  }, [clearWalletError, isWalletRejected, showToast])

  return {
    isMetaMaskMissing,
    inlineError,
    clearWalletError,
  }
}

