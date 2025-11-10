import Link from 'next/link'
import { AlertCircle } from 'lucide-react'

export default function UnauthorizedPage() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-navy to-navy-dark p-4">
      <div className="max-w-md w-full bg-white/10 backdrop-blur-lg rounded-2xl p-8 border border-white/20 text-center">
        <div className="w-20 h-20 rounded-full bg-red-500/20 flex items-center justify-center mx-auto mb-6">
          <AlertCircle className="w-10 h-10 text-red-500" />
        </div>
        <h1 className="text-3xl font-bold text-white mb-4">Access Denied</h1>
        <p className="text-white/70 mb-8">
          You don't have permission to access the admin panel. Please contact your administrator for access.
        </p>
        <Link
          href="/login"
          className="inline-block px-6 py-3 bg-gold text-navy rounded-lg hover:bg-gold-dark transition-colors font-semibold"
        >
          Back to Login
        </Link>
      </div>
    </div>
  )
}


