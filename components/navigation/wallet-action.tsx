import { Wallet } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { cn } from '@/components/ui/utils'
import { formatAddress } from '@/lib/wallet/format-address'
import { useWallet } from '@/providers/wallet-provider'
import { useWalletFeedback } from '@/components/navigation/use-wallet-feedback'
import { MetaMaskInstallDialog } from '@/components/navigation/metamask-install-dialog'

type WalletActionProps = {
  className?: string
}

export function WalletAction({ className }: WalletActionProps) {
  const { address, connectWallet, status } = useWallet()
  const { clearWalletError, inlineError, isMetaMaskMissing } = useWalletFeedback()
  const isConnecting = status === 'connecting'
  const formattedAddress = address ? formatAddress(address) : null

  return (
    <div className="relative">
      <Button
        type="button"
        disabled={isConnecting}
        aria-label={formattedAddress ? `Wallet connected: ${formattedAddress}` : 'Connect Wallet'}
        className={cn(
          'h-9 gap-1.5 rounded-full bg-brand px-3.5 text-[13px] font-semibold text-white transition-colors hover:bg-brand-hover disabled:cursor-not-allowed disabled:opacity-70',
          formattedAddress &&
            'border border-success/40 bg-success/10 font-mono text-[12.5px] text-emerald-200 hover:bg-success/15',
          className,
        )}
        onClick={() => void connectWallet()}
      >
        {formattedAddress ? (
          <span aria-hidden className="relative flex h-2 w-2">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-success opacity-75" />
            <span className="relative inline-flex h-2 w-2 rounded-full bg-success" />
          </span>
        ) : (
          <Wallet className="h-3.5 w-3.5" aria-hidden="true" />
        )}
        {isConnecting ? 'Connecting…' : formattedAddress || 'Connect Wallet'}
      </Button>

      {inlineError ? (
        <p role="alert" className="absolute right-0 top-10 w-52 text-right text-xs text-red-300">
          {inlineError}
        </p>
      ) : null}

      <MetaMaskInstallDialog
        open={isMetaMaskMissing}
        onOpenChange={(open) => {
          if (!open) {
            clearWalletError()
          }
        }}
      />
    </div>
  )
}
