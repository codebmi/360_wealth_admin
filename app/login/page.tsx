'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import Image from 'next/image'

export default function LoginPage() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [otpCode, setOtpCode] = useState('')
  const [loading, setLoading] = useState(false)
  const [sendingOtp, setSendingOtp] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [step, setStep] = useState<'password' | 'otp'>('password')
  const router = useRouter()
  const supabase = createClient()

  const handlePasswordLogin = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError(null)

    try {
      // Sign in with Supabase
      const { data: authData, error: authError } = await supabase.auth.signInWithPassword({
        email,
        password,
      })

      if (authError) {
        throw authError
      }

      if (!authData.user) {
        throw new Error('No user data returned')
      }

      // Check if user is admin
      const { data: adminUser, error: adminError } = await supabase
        .from('admin_users')
        .select('id, is_active')
        .eq('id', authData.user.id)
        .single()

      if (adminError || !adminUser) {
        await supabase.auth.signOut()
        throw new Error('Unauthorized: You are not an admin user')
      }

      if (!adminUser.is_active) {
        await supabase.auth.signOut()
        throw new Error('Your admin account has been deactivated')
      }

      // Password login successful, now sign out and send MFA OTP
      // We sign out because we'll create a new session after OTP verification
      await supabase.auth.signOut()
      
      setSendingOtp(true)
      console.log('📧 Sending OTP email to:', email)
      
      const { data: otpData, error: otpError } = await supabase.auth.signInWithOtp({
        email,
        options: {
          shouldCreateUser: false,
          // This will send an OTP code to email
        },
      })

      console.log('📧 OTP Response:', { data: otpData, error: otpError })

      if (otpError) {
        console.error('❌ OTP Error:', otpError)
        throw new Error(`Failed to send verification code: ${otpError.message}`)
      }

      // Move to OTP step
      setStep('otp')
      setError(null)
      console.log('✅ OTP email sent successfully, moved to OTP step')
    } catch (err: any) {
      setError(err.message || 'An error occurred during login')
      // Sign out if there was an error
      await supabase.auth.signOut()
    } finally {
      setLoading(false)
      setSendingOtp(false)
    }
  }

  const handleOtpVerification = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError(null)

    if (otpCode.length !== 6) {
      setError('Please enter a 6-digit code')
      setLoading(false)
      return
    }

    try {
      // Verify the OTP code
      const { data: verifyData, error: verifyError } = await supabase.auth.verifyOtp({
        email,
        token: otpCode,
        type: 'email',
      })

      if (verifyError) {
        throw verifyError
      }

      if (!verifyData.user || !verifyData.session) {
        throw new Error('Verification failed')
      }

      // Check if user is admin (again after MFA)
      const { data: adminUser, error: adminError } = await supabase
        .from('admin_users')
        .select('id, is_active')
        .eq('id', verifyData.user.id)
        .single()

      if (adminError || !adminUser) {
        await supabase.auth.signOut()
        throw new Error('Unauthorized: You are not an admin user')
      }

      if (!adminUser.is_active) {
        await supabase.auth.signOut()
        throw new Error('Your admin account has been deactivated')
      }

      // Update last login
      await supabase
        .from('admin_users')
        .update({ last_login: new Date().toISOString() })
        .eq('id', verifyData.user.id)

      // Redirect to dashboard
      router.push('/dashboard')
      router.refresh()
    } catch (err: any) {
      setError(err.message || 'Invalid verification code. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  const handleResendOtp = async () => {
    setSendingOtp(true)
    setError(null)
    try {
      const { error: otpError } = await supabase.auth.signInWithOtp({
        email,
        options: {
          shouldCreateUser: false,
        },
      })

      if (otpError) {
        throw new Error(`Failed to resend code: ${otpError.message}`)
      }

      setError(null)
      alert('Verification code sent! Please check your email.')
    } catch (err: any) {
      setError(err.message || 'Failed to resend code')
    } finally {
      setSendingOtp(false)
    }
  }

  const handleBack = () => {
    setStep('password')
    setOtpCode('')
    setError(null)
    supabase.auth.signOut()
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-navy to-navy-dark">
      <div className="max-w-md w-full mx-4">
        {/* Logo */}
        <div className="text-center mb-8">
          <div className="inline-block bg-white/10 p-4 rounded-2xl backdrop-blur-sm">
            <Image 
              src="/images/logo_icon.png" 
              alt="Aureus 360" 
              width={80} 
              height={80}
              className="mx-auto"
            />
          </div>
          <h1 className="text-3xl font-bold text-white mt-6">Aureus 360 Admin</h1>
          <p className="text-white/70 mt-2">Sign in to access the admin panel</p>
        </div>

        {/* Login Form */}
        <div className="bg-white/10 backdrop-blur-lg rounded-2xl p-8 border border-white/20">
          {step === 'password' ? (
            <form onSubmit={handlePasswordLogin} className="space-y-6">
              {error && (
                <div className="bg-red-500/20 border border-red-500/50 rounded-lg p-4 text-white text-sm">
                  {error}
                </div>
              )}

              <div>
                <label htmlFor="email" className="block text-sm font-medium text-white/90 mb-2">
                  Email Address
                </label>
                <input
                  id="email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  disabled={loading}
                  className="w-full px-4 py-3 bg-white/10 border border-white/20 rounded-lg text-white placeholder-white/50 focus:outline-none focus:ring-2 focus:ring-gold focus:border-transparent transition disabled:opacity-50"
                  placeholder="admin@aureus.com"
                />
              </div>

              <div>
                <label htmlFor="password" className="block text-sm font-medium text-white/90 mb-2">
                  Password
                </label>
                <input
                  id="password"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  disabled={loading}
                  className="w-full px-4 py-3 bg-white/10 border border-white/20 rounded-lg text-white placeholder-white/50 focus:outline-none focus:ring-2 focus:ring-gold focus:border-transparent transition disabled:opacity-50"
                  placeholder="Enter your password"
                />
              </div>

              <button
                type="submit"
                disabled={loading || sendingOtp}
                className="w-full bg-gradient-to-r from-gold-light to-gold hover:from-gold to-gold-dark text-navy font-semibold py-3 px-4 rounded-lg transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed transform hover:scale-[1.02] active:scale-[0.98]"
              >
                {loading || sendingOtp ? (
                  <span className="flex items-center justify-center">
                    <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-navy" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                    </svg>
                    {sendingOtp ? 'Sending verification code...' : 'Signing in...'}
                  </span>
                ) : (
                  'Sign In'
                )}
              </button>
            </form>
          ) : (
            <form onSubmit={handleOtpVerification} className="space-y-6">
              {error && (
                <div className="bg-red-500/20 border border-red-500/50 rounded-lg p-4 text-white text-sm">
                  {error}
                </div>
              )}

              <div className="text-center mb-4">
                <div className="inline-flex items-center justify-center w-16 h-16 bg-gold/20 rounded-full mb-4">
                  <svg className="w-8 h-8 text-gold" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                  </svg>
                </div>
                <h2 className="text-xl font-bold text-white mb-2">Check your email</h2>
                <p className="text-white/70 text-sm">
                  We've sent a 6-digit verification code to
                </p>
                <p className="text-gold font-semibold mt-1">{email}</p>
              </div>

              <div>
                <label className="block text-sm font-medium text-white/90 mb-4 text-center">
                  Enter Verification Code
                </label>
                <div className="flex items-center justify-center gap-2 mb-3">
                  {[0, 1, 2, 3, 4, 5].map((index) => (
                    <input
                      key={index}
                      type="text"
                      inputMode="numeric"
                      pattern="[0-9]*"
                      maxLength={1}
                      value={otpCode[index] || ''}
                      onChange={(e) => {
                        const value = e.target.value.replace(/\D/g, '').slice(0, 1)
                        if (value) {
                          const newCode = otpCode.split('')
                          newCode[index] = value
                          const updatedCode = newCode.join('').slice(0, 6)
                          setOtpCode(updatedCode)
                          
                          // Auto-focus next input
                          if (index < 5 && value) {
                            const nextInput = document.getElementById(`otp-${index + 1}`)
                            nextInput?.focus()
                          }
                        } else {
                          // Handle backspace
                          const newCode = otpCode.split('')
                          newCode[index] = ''
                          setOtpCode(newCode.join(''))
                        }
                      }}
                      onKeyDown={(e) => {
                        // Handle backspace to go to previous input
                        if (e.key === 'Backspace' && !otpCode[index] && index > 0) {
                          const prevInput = document.getElementById(`otp-${index - 1}`)
                          prevInput?.focus()
                        }
                        // Handle arrow keys
                        if (e.key === 'ArrowLeft' && index > 0) {
                          const prevInput = document.getElementById(`otp-${index - 1}`)
                          prevInput?.focus()
                        }
                        if (e.key === 'ArrowRight' && index < 5) {
                          const nextInput = document.getElementById(`otp-${index + 1}`)
                          nextInput?.focus()
                        }
                      }}
                      onPaste={(e) => {
                        e.preventDefault()
                        const pastedData = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, 6)
                        if (pastedData.length > 0) {
                          setOtpCode(pastedData)
                          // Focus the last filled input or the last input
                          const focusIndex = Math.min(pastedData.length - 1, 5)
                          const nextInput = document.getElementById(`otp-${focusIndex}`)
                          nextInput?.focus()
                        }
                      }}
                      id={`otp-${index}`}
                      required
                      disabled={loading}
                      className="w-14 h-14 bg-white/10 border-2 border-white/20 rounded-lg text-white text-center text-2xl font-bold font-mono focus:outline-none focus:ring-2 focus:ring-gold focus:border-gold transition-all disabled:opacity-50 hover:border-white/30"
                      autoFocus={index === 0 && otpCode.length === 0}
                    />
                  ))}
                </div>
                <p className="text-xs text-white/50 text-center mt-2">
                  Enter the 6-digit code from your email
                </p>
              </div>

              <div className="space-y-3">
                <button
                  type="submit"
                  disabled={loading || otpCode.length !== 6}
                  className="w-full bg-gradient-to-r from-gold-light to-gold hover:from-gold to-gold-dark text-navy font-semibold py-3 px-4 rounded-lg transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed transform hover:scale-[1.02] active:scale-[0.98]"
                >
                  {loading ? (
                    <span className="flex items-center justify-center">
                      <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-navy" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                      </svg>
                      Verifying...
                    </span>
                  ) : (
                    'Verify Code'
                  )}
                </button>

                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={handleBack}
                    disabled={loading}
                    className="flex-1 px-4 py-2 bg-white/5 hover:bg-white/10 text-white text-sm rounded-lg transition-colors disabled:opacity-50"
                  >
                    Back
                  </button>
                  <button
                    type="button"
                    onClick={handleResendOtp}
                    disabled={loading || sendingOtp}
                    className="flex-1 px-4 py-2 bg-white/5 hover:bg-white/10 text-white text-sm rounded-lg transition-colors disabled:opacity-50"
                  >
                    {sendingOtp ? 'Sending...' : 'Resend Code'}
                  </button>
                </div>
              </div>
            </form>
          )}

          <div className="mt-6 text-center">
            <p className="text-white/60 text-sm">
              Contact your administrator for access
            </p>
          </div>
        </div>

        {/* Footer */}
        <p className="text-center text-white/50 text-sm mt-8">
          © {new Date().getFullYear()} Aureus Adviseurs. All rights reserved.
        </p>
      </div>
    </div>
  )
}


