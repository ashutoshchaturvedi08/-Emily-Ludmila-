'use client'

import React from 'react'
import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { signInSchema, type SignInFormValues } from '@/lib/validation/auth'
import { useAuth } from '@/providers/auth-provider'
import { useWallet } from '@/providers/wallet-provider'
import { MetaMaskInstallDialog } from '@/components/navigation/metamask-install-dialog'
import { useWalletFeedback } from '@/components/navigation/use-wallet-feedback'
import { Github, Mail, Wallet } from 'lucide-react'

interface SignInModalProps {
  isOpen: boolean
  onClose: () => void
}

export function SignInModal({ isOpen, onClose }: SignInModalProps) {
  const { signIn } = useAuth()
  const { cancelWalletConnection, connectWallet, status } = useWallet()
  const { clearWalletError, inlineError, isMetaMaskMissing } = useWalletFeedback(isOpen)
  const isConnectingWallet = status === 'connecting'
  const {
    formState: { errors },
    handleSubmit,
    register,
    reset,
  } = useForm<SignInFormValues>({
    resolver: zodResolver(signInSchema),
    defaultValues: {
      email: '',
      password: '',
    },
  })

  function handleModalClose() {
    cancelWalletConnection()
    onClose()
  }

  function onSubmit(values: SignInFormValues) {
    cancelWalletConnection()
    signIn(values.email)
    reset()
    onClose()
  }

  function mockSignIn(email: string) {
    cancelWalletConnection()
    signIn(email)
    reset()
    onClose()
  }

  async function handleMetaMaskSignIn() {
    const account = await connectWallet()
    if (!account) {
      return
    }

    signIn(account, 'MetaMask Investor')
    reset()
    onClose()
  }

  return (
    <>
      <Dialog
        open={isOpen && !isMetaMaskMissing}
        onOpenChange={(open) => {
          if (!open) {
            handleModalClose()
          }
        }}
      >
        <DialogContent className="sm:max-w-[425px] bg-gray-800/90 backdrop-blur-lg text-white border-gray-700">
          <DialogTitle className="text-2xl font-bold text-center">Sign In</DialogTitle>
          <DialogDescription className="sr-only">
            Sign in with a mock account to preview the investor experience.
          </DialogDescription>

          <div className="grid gap-6">
            <div className="space-y-2 text-center">
              <p className="text-gray-400">Choose your preferred sign in method</p>
            </div>

            <div className="space-y-4">
              <Button
                type="button"
                variant="outline"
                disabled={isConnectingWallet}
                className="w-full bg-white/5 border-gray-700 hover:bg-white/10 text-white space-x-2"
                onClick={() => void handleMetaMaskSignIn()}
              >
                <Wallet className="h-5 w-5" aria-hidden="true" />
                <span>{isConnectingWallet ? 'Connecting MetaMask…' : 'Sign in with MetaMask'}</span>
              </Button>
              {isConnectingWallet ? (
                <div className="flex items-center justify-between gap-2 rounded-md border border-blue-500/30 bg-blue-500/10 px-3 py-2 text-xs text-blue-200">
                  <span>
                    Check your MetaMask extension in the browser toolbar if the popup did not open.
                  </span>
                  <button
                    type="button"
                    className="shrink-0 font-semibold text-white underline hover:text-blue-100"
                    onClick={cancelWalletConnection}
                  >
                    Cancel
                  </button>
                </div>
              ) : null}
              <Button
                type="button"
                variant="outline"
                className="w-full bg-white/5 border-gray-700 hover:bg-white/10 text-white space-x-2"
                onClick={() => mockSignIn('demo@github.com')}
              >
                <Github className="h-5 w-5" />
                <span>Continue with Github</span>
              </Button>
              <Button
                type="button"
                variant="outline"
                className="w-full bg-white/5 border-gray-700 hover:bg-white/10 text-white space-x-2"
                onClick={() => mockSignIn('demo@email.com')}
              >
                <Mail className="h-5 w-5" />
                <span>Continue with Email</span>
              </Button>
              {inlineError ? (
                <p role="alert" className="text-center text-sm text-red-300">
                  {inlineError}
                </p>
              ) : null}
            </div>

            <div className="relative">
              <div className="absolute inset-0 flex items-center">
                <span className="w-full border-t border-gray-700" />
              </div>
              <div className="relative flex justify-center text-xs uppercase">
                <span className="bg-gray-800/90 px-2 text-gray-400">Or</span>
              </div>
            </div>

            <form className="space-y-4" onSubmit={handleSubmit(onSubmit)} noValidate>
              <div className="space-y-2">
                <Label htmlFor="email" className="text-gray-300">
                  Email
                </Label>
                <Input
                  id="email"
                  placeholder="john@example.com"
                  type="email"
                  aria-invalid={Boolean(errors.email)}
                  aria-describedby={errors.email ? 'email-error' : undefined}
                  className="bg-white/5 border-gray-700 text-white placeholder:text-gray-500 focus-visible:ring-blue-500"
                  {...register('email')}
                />
                {errors.email ? (
                  <p id="email-error" role="alert" className="text-sm text-red-300">
                    {errors.email.message}
                  </p>
                ) : null}
              </div>
              <div className="space-y-2">
                <Label htmlFor="password" className="text-gray-300">
                  Password
                </Label>
                <Input
                  id="password"
                  type="password"
                  aria-invalid={Boolean(errors.password)}
                  aria-describedby={errors.password ? 'password-error' : undefined}
                  className="bg-white/5 border-gray-700 text-white placeholder:text-gray-500 focus-visible:ring-blue-500"
                  {...register('password')}
                />
                {errors.password ? (
                  <p id="password-error" role="alert" className="text-sm text-red-300">
                    {errors.password.message}
                  </p>
                ) : null}
              </div>
              <Button type="submit" className="w-full bg-brand hover:bg-brand-hover text-white">
                Sign In
              </Button>
            </form>

            <div className="text-center text-sm">
              <a href="#" className="text-brand hover:text-brand-hover">
                Forgot password?
              </a>
            </div>

            <div className="text-center text-sm text-gray-400">
              Don&apos;t have an account?{' '}
              <a href="#" className="text-brand hover:text-brand-hover">
                Sign up
              </a>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      <MetaMaskInstallDialog
        open={isMetaMaskMissing}
        onOpenChange={(open) => {
          if (!open) {
            clearWalletError()
          }
        }}
      />
    </>
  )
}
