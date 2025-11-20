'use client'

import { useEffect, useState } from 'react'
import { useParams, useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { ArrowLeft, Loader2, Trash2 } from 'lucide-react'
import Link from 'next/link'

export default function FlowDetailPage() {
  const { id } = useParams<{ id: string }>()
  const router = useRouter()
  const supabase = createClient()
  const [row, setRow] = useState<any>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [deleting, setDeleting] = useState(false)
  const [confirmDelete, setConfirmDelete] = useState(false)

  useEffect(() => {
    const load = async () => {
      setLoading(true)
      setError(null)
      try {
        // Fetch analysis row only
        const { data, error } = await supabase
          .from('analyses')
          .select(`*`)
          .eq('id', id)
          .single()
        if (error) throw error
        let enriched: any = data
        // Fetch profile if user_id exists
        if (data?.user_id) {
          const { data: prof, error: profErr } = await supabase
            .from('profiles')
            .select('id, full_name, email')
            .eq('id', data.user_id)
            .single()
          if (!profErr && prof) {
            enriched = { ...data, profiles: prof }
          }
        }
        setRow(enriched)
      } catch (e: any) {
        setError(e.message || 'Failed to load flow')
      } finally {
        setLoading(false)
      }
    }
    load()
    const channel = supabase
      .channel('analyses_detail_changes')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'analyses', filter: `id=eq.${id}` }, () => load())
      .subscribe()
    return () => { supabase.removeChannel(channel) }
  }, [id, supabase])

  // Helper to format timestamp in local timezone
  const formatTime = (isoString: string | null) => {
    if (!isoString) return '-'
    try {
      // Parse the timestamp
      const date = new Date(isoString)
      
      if (isNaN(date.getTime())) {
        return '-'
      }
      
      // Use UTC components directly - the timestamp appears to already be in local time
      // despite the +00:00 indicator, so we use UTC methods to avoid double conversion
      const year = date.getUTCFullYear()
      const month = date.getUTCMonth() + 1
      const day = date.getUTCDate()
      const hours = date.getUTCHours()
      const minutes = date.getUTCMinutes()
      const seconds = date.getUTCSeconds()
      
      // Format with padding
      const pad = (n: number) => n.toString().padStart(2, '0')
      
      return `${pad(day)}-${pad(month)}-${year}, ${pad(hours)}:${pad(minutes)}:${pad(seconds)}`
    } catch (e) {
      console.error('Error formatting time:', e, isoString)
      return '-'
    }
  }

  // Delete analysis flow
  const handleDelete = async () => {
    setDeleting(true)
    try {
      const { error: delErr } = await supabase
        .from('analyses')
        .delete()
        .eq('id', id)
      
      if (delErr) {
        setError('Failed to delete: ' + delErr.message)
        setDeleting(false)
      } else {
        // Redirect to flows list after deletion
        router.push('/dashboard/flows')
      }
    } catch (e: any) {
      setError('Error deleting flow: ' + e.message)
      setDeleting(false)
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <Link href="/dashboard/flows" className="text-white/70 hover:text-white flex items-center gap-2">
          <ArrowLeft className="w-4 h-4" /> Back
        </Link>
      </div>
      <div>
        <h1 className="text-2xl font-bold text-white">Flow Detail</h1>
        <p className="text-white/60">ID: {id}</p>
      </div>
      {loading ? (
        <div className="flex items-center justify-center py-16 text-white/70">
          <Loader2 className="w-5 h-5 animate-spin mr-2" /> Loading...
        </div>
      ) : error ? (
        <div className="text-red-400">{error}</div>
      ) : !row ? (
        <div className="text-white/70">Not found.</div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-6">
            <div className="rounded-xl border border-gold/20 bg-navy-darker">
              <div className="p-4 border-b border-white/10">
                <h2 className="text-white font-semibold">Meta</h2>
              </div>
              <div className="p-4 text-white/80 text-sm space-y-3">
                {row.name && (
                  <div><span className="text-white/60">Name:</span> <span className="text-gold font-semibold">{row.name}</span></div>
                )}
                <div><span className="text-white/60">User:</span> {row.is_guest ? (row.guest_name || 'Guest') : (row.profiles?.full_name || 'Unknown')}</div>
                <div><span className="text-white/60">Email:</span> {row.is_guest ? (row.guest_email || '-') : (row.profiles?.email || '-')}</div>
                <div><span className="text-white/60">Status:</span> {row.status ?? (row.is_completed ? 'completed' : (row.progress_percent ?? 0) > 0 ? 'in_progress' : 'not_started')}</div>
                <div><span className="text-white/60">Progress:</span> {Math.round(row.progress_percent ?? 0)}%</div>
                <div><span className="text-white/60">Started:</span> {formatTime(row.created_at)}</div>
                <div><span className="text-white/60">Updated:</span> {formatTime(row.last_activity_at || row.updated_at)}</div>
                <div><span className="text-white/60">Completed:</span> {row.is_completed ? 'Yes' : '-'}</div>
                
                {row.data && (
                  <>
                    <div className="border-t border-white/10 pt-3 mt-3">
                      <div className="text-white/60 mb-2">Selected Categories:</div>
                      <div className="flex flex-wrap gap-2">
                        {row.data.selectedCategories ? (
                          row.data.selectedCategories.map((cat: string, idx: number) => {
                            const catName = cat.replace('Category.', '');
                            const data = row.data[catName + 'List'] || (catName === 'eigenWoning' ? row.data.eigenWoning : null);
                            const isFilled = (Array.isArray(data) && data.length > 0) || (data && typeof data === 'object' && Object.keys(data).length > 0);
                            return (
                              <span
                                key={idx}
                                className={`px-2 py-1 rounded text-xs font-semibold ${
                                  isFilled
                                    ? 'bg-green-500/20 text-green-300 border border-green-500/30'
                                    : 'bg-yellow-500/20 text-yellow-300 border border-yellow-500/30'
                                }`}
                              >
                                {catName}
                              </span>
                            );
                          })
                        ) : (
                          <span className="text-white/50">None selected</span>
                        )}
                      </div>
                    </div>
                    
                    <div className="border-t border-white/10 pt-3">
                      <div className="text-white/60 mb-2">Category Completion Status:</div>
                      <div className="space-y-1 text-xs">
                        {row.data.selectedCategories ? (
                          row.data.selectedCategories.map((cat: string, idx: number) => {
                            const catName = cat.replace('Category.', '');
                            const data = row.data[catName + 'List'] || (catName === 'eigenWoning' ? row.data.eigenWoning : null);
                            const isFilled = (Array.isArray(data) && data.length > 0) || (data && typeof data === 'object' && Object.keys(data).length > 0);
                            return (
                              <div key={idx} className="flex items-center gap-2">
                                <span className={`w-2 h-2 rounded-full ${isFilled ? 'bg-green-400' : 'bg-yellow-400'}`}></span>
                                <span className="text-white/70">{catName}</span>
                                <span className={isFilled ? 'text-green-400' : 'text-yellow-400'}>
                                  {isFilled ? '✓ Filled' : '○ Empty'}
                                </span>
                              </div>
                            );
                          })
                        ) : (
                          <span className="text-white/50">No categories selected</span>
                        )}
                      </div>
                    </div>
                  </>
                )}
              </div>
            </div>
            <div className="rounded-xl border border-gold/20 bg-navy-darker">
              <div className="p-4 border-b border-white/10">
                <h2 className="text-white font-semibold">Filled Data</h2>
              </div>
              <div className="p-4">
                <pre className="text-white/80 text-xs overflow-auto max-h-[60vh]">
{JSON.stringify(row.data ?? row.payload ?? row, null, 2)}
                </pre>
              </div>
            </div>
          </div>
          <div className="space-y-6">
            <div className="rounded-xl border border-gold/20 bg-navy-darker">
              <div className="p-4 border-b border-white/10">
                <h2 className="text-white font-semibold">Actions</h2>
              </div>
              <div className="p-4 space-y-3">
                <button className="w-full px-3 py-2 rounded-lg bg-white/5 text-white border border-white/10 hover:bg-white/10">
                  Mark Completed
                </button>
                <button className="w-full px-3 py-2 rounded-lg bg-white/5 text-white border border-white/10 hover:bg-white/10">
                  Reset Progress
                </button>
                {!confirmDelete ? (
                  <button 
                    onClick={() => setConfirmDelete(true)}
                    disabled={deleting}
                    className="w-full px-3 py-2 rounded-lg bg-red-500/20 text-red-300 border border-red-500/30 hover:bg-red-500/30 flex items-center justify-center gap-2 disabled:opacity-50"
                  >
                    <Trash2 className="w-4 h-4" /> Delete Flow
                  </button>
                ) : (
                  <div className="space-y-2">
                    <p className="text-red-300 text-sm text-center">Are you sure?</p>
                    <div className="flex gap-2">
                      <button 
                        onClick={handleDelete}
                        disabled={deleting}
                        className="flex-1 px-3 py-2 rounded-lg bg-red-600 text-white hover:bg-red-700 disabled:opacity-50"
                      >
                        {deleting ? 'Deleting...' : 'Delete'}
                      </button>
                      <button 
                        onClick={() => setConfirmDelete(false)}
                        disabled={deleting}
                        className="flex-1 px-3 py-2 rounded-lg bg-white/10 text-white hover:bg-white/20 disabled:opacity-50"
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

