'use client'

import { useEffect, useMemo, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import Link from 'next/link'
import { CheckCircle2, Clock, Loader2, RefreshCw, Search, User, Trash2 } from 'lucide-react'

type FlowRow = {
  id: string
  user_id: string | null
  created_at: string
  updated_at?: string | null
  completed_at?: string | null
  status: string | null
  is_guest?: boolean | null
  guest_name?: string | null
  guest_email?: string | null
  progress_percent?: number | null
  last_activity_at?: string | null
  is_completed?: boolean | null
  name?: string | null
  profiles?: { id: string; full_name: string | null; email: string | null } | null
}

const statusOrder: Record<string, number> = {
  'completed': 0,
  'in_progress': 1,
  'not_started': 2,
  'unknown': 3,
}

export default function FlowsPage() {
  const supabase = createClient()
  const [rows, setRows] = useState<FlowRow[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [filter, setFilter] = useState<'all' | 'completed' | 'in_progress' | 'not_started'>('all')
  const [q, setQ] = useState('')
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set())
  const [deleting, setDeleting] = useState(false)

  const load = async () => {
    setLoading(true)
    setError(null)
    try {
      // 1) Fetch analyses first (without join)
      console.log('📊 Fetching analyses...')
      const { data, error } = await supabase
        .from('analyses')
        .select(`*`)
        .order('created_at', { ascending: false })

      console.log('📊 Analyses response:', { count: data?.length, error: error?.message })
      if (error) throw error
      const analysesRows = (data as any as FlowRow[]) || []
      console.log('✅ Got ' + analysesRows.length + ' analyses')
      
      // Debug: Check for guest analyses
      const guestCount = analysesRows.filter(r => r.is_guest === true).length
      const userCount = analysesRows.filter(r => r.is_guest !== true && r.user_id).length
      const nullUserCount = analysesRows.filter(r => !r.is_guest && !r.user_id).length
      console.log('👥 Guest analyses:', guestCount, 'User analyses:', userCount, 'Null user:', nullUserCount)

      // 2) Fetch profiles for distinct user_ids (if any)
      const userIds = Array.from(new Set(analysesRows.map(r => r.user_id).filter(Boolean))) as string[]
      console.log('👥 Fetching profiles for ' + userIds.length + ' users')
      let profilesMap: Record<string, { id: string; full_name: string | null; email: string | null }> = {}
      if (userIds.length > 0) {
        const { data: profilesData, error: profilesError } = await supabase
          .from('profiles')
          .select('id, full_name, email')
          .in('id', userIds)
        console.log('👥 Profiles response:', { count: profilesData?.length, error: profilesError?.message })
        if (profilesError) {
          // Do not fail whole page on profile fetch; just log and continue
          console.warn('Profiles fetch error:', profilesError.message)
        } else {
          profilesMap = (profilesData || []).reduce((acc: any, p: any) => {
            acc[p.id] = { id: p.id, full_name: p.full_name, email: p.email }
            return acc
          }, {})
        }
      }

      // 3) Attach profiles to rows and filter out orphaned analyses (where profile was deleted)
      // Only show analyses that are:
      // - Guest analyses (is_guest = true), OR
      // - User analyses where the profile still exists
      const enriched = analysesRows
        .map(r => ({
          ...r,
          profiles: r.user_id ? profilesMap[r.user_id] ?? null : null,
        }))
        .filter(r => {
          // Keep guest analyses (they don't have a user_id or profile)
          if (r.is_guest === true) return true;
          // If there's a user_id, the profile MUST exist
          if (r.user_id) {
            // Only keep if profile exists
            if (r.profiles) return true;
            // Filter out orphaned analyses (user_id exists but profile was deleted)
            console.log('🗑️  Filtering out orphaned analysis:', r.id, 'user_id:', r.user_id, 'profile exists:', !!r.profiles);
            return false;
          }
          // If no user_id and not a guest, filter it out (orphaned)
          if (!r.user_id && r.is_guest !== true) {
            console.log('🗑️  Filtering out analysis without user_id and not guest:', r.id);
            return false;
          }
          return false;
        })

      console.log('🎯 Setting ' + enriched.length + ' rows to state (filtered out orphaned analyses)')
      setRows(enriched)
    } catch (e: any) {
      console.error('❌ Error loading flows:', e)
      setError(e.message || 'Failed to load flows')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    load()
    // realtime subscription
    const channel = supabase
      .channel('analyses_changes')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'analyses' },
        (payload) => {
          console.log('🔴 REALTIME: New analyses change detected!', payload)
          load()
        }
      )
      .subscribe((status) => {
        console.log('🟢 REALTIME subscription status:', status)
      })
    return () => { supabase.removeChannel(channel) }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const handleDeleteSelected = async () => {
    if (selectedIds.size === 0) {
      alert('Please select at least one flow to delete')
      return
    }

    const idsToDelete = Array.from(selectedIds)
    console.log('🗑️  Deleting flows:', idsToDelete)

    if (!confirm(`Are you sure you want to delete ${idsToDelete.length} flow(s)? This action cannot be undone.`)) {
      return
    }

    setDeleting(true)
    try {
      const { data, error } = await supabase
        .from('analyses')
        .delete()
        .in('id', idsToDelete)
        .select()

      console.log('Delete response:', { data, error })

      if (error) {
        console.error('Delete error details:', error)
        throw error
      }

      alert(`Successfully deleted ${idsToDelete.length} flow(s)`)
      setSelectedIds(new Set())
      load()
    } catch (e: any) {
      console.error('Error deleting flows:', e)
      alert(`Error deleting flows: ${e.message || e.toString()}`)
    } finally {
      setDeleting(false)
    }
  }

  const handleToggleSelect = (id: string) => {
    const newSelected = new Set(selectedIds)
    if (newSelected.has(id)) {
      newSelected.delete(id)
      console.log('Deselected flow:', id, 'Total selected:', newSelected.size)
    } else {
      newSelected.add(id)
      console.log('Selected flow:', id, 'Total selected:', newSelected.size)
    }
    setSelectedIds(newSelected)
  }

  const filtered = useMemo(() => {
    const list = rows
      .map((r) => {
        const s =
          r.status ??
          (r.is_completed ? 'completed' : (r.progress_percent ?? 0) > 0 ? 'in_progress' : 'not_started')
        return { ...r, _computedStatus: s }
      })
      .filter((r) => {
        if (filter !== 'all' && r._computedStatus !== filter) return false
        if (!q) return true
        const hay = [
          r.id,
          r.name || '',
          r.profiles?.full_name || '',
          r.profiles?.email || '',
          r.guest_name || '',
          r.guest_email || '',
          r._computedStatus,
        ].join(' ').toLowerCase()
        return hay.includes(q.toLowerCase())
      })
      .sort((a, b) => (statusOrder[a._computedStatus] - statusOrder[b._computedStatus]))
    return list
  }, [rows, filter, q])

  const handleSelectAll = () => {
    const filteredIds = new Set(filtered.map(r => r.id))
    const allFilteredSelected = filtered.length > 0 && filtered.every(r => selectedIds.has(r.id))
    
    if (allFilteredSelected) {
      // Deselect all filtered items
      const newSelected = new Set(selectedIds)
      filteredIds.forEach(id => newSelected.delete(id))
      setSelectedIds(newSelected)
    } else {
      // Select all filtered items
      const newSelected = new Set(selectedIds)
      filteredIds.forEach(id => newSelected.add(id))
      setSelectedIds(newSelected)
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white">Question Flows</h1>
        <p className="text-white/60">Live overview of all started and completed flows.</p>
      </div>

      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
        <div className="flex items-center gap-2">
          {(['all','in_progress','completed','not_started'] as const).map((f) => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              className={`px-3 py-2 rounded-lg text-sm border ${
                filter === f 
                  ? 'bg-gradient-to-r from-gold to-gold-light text-navy-darker border-gold/30 shadow-lg shadow-gold/20' 
                  : 'text-white/80 border-white/10 hover:bg-white/5'
              }`}
            >
              {f === 'all' ? 'All' : f.replace('_',' ').replace(/\b\w/g, c => c.toUpperCase())}
            </button>
          ))}
          {selectedIds.size > 0 && (
            <button
              onClick={(e) => {
                e.preventDefault()
                e.stopPropagation()
                console.log('Delete button clicked, selectedIds:', Array.from(selectedIds))
                handleDeleteSelected()
              }}
              disabled={deleting}
              className="ml-2 px-3 py-2 rounded-lg text-sm bg-red-500/20 text-red-300 border border-red-500/30 hover:bg-red-500/30 flex items-center gap-1 disabled:opacity-50 cursor-pointer"
              title={`Delete ${selectedIds.size} selected`}
            >
              <Trash2 className="w-4 h-4" /> Delete ({selectedIds.size})
            </button>
          )}
          <button
            onClick={load}
            className="ml-2 px-3 py-2 rounded-lg text-sm text-white/80 border border-white/10 hover:bg-white/5 flex items-center gap-1"
            title="Refresh"
          >
            <RefreshCw className="w-4 h-4" /> Refresh
          </button>
        </div>

        <div className="relative">
          <Search className="w-4 h-4 text-white/50 absolute left-3 top-3" />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search by name, email, id..."
            className="pl-9 pr-3 py-2 rounded-lg bg-navy border border-white/10 text-white placeholder-white/40 w-72"
          />
        </div>
      </div>

      <div className="rounded-xl overflow-hidden border border-gold/20 bg-navy-darker">
        <div className="grid grid-cols-12 bg-gradient-to-r from-gold/20 to-gold/10 text-gold font-semibold text-sm">
          <div className="col-span-1 px-4 py-3 border-r border-white/10">
            <input
              type="checkbox"
              checked={filtered.length > 0 && filtered.every(r => selectedIds.has(r.id))}
              onChange={handleSelectAll}
              className="w-4 h-4 text-gold border-white/30 rounded focus:ring-gold cursor-pointer"
            />
          </div>
          <div className="col-span-2 px-4 py-3 border-r border-white/10">Analysis Name</div>
          <div className="col-span-2 px-4 py-3 border-r border-white/10">User / Guest</div>
          <div className="col-span-1 px-4 py-3 border-r border-white/10">Status</div>
          <div className="col-span-1 px-4 py-3 border-r border-white/10">Progress</div>
          <div className="col-span-2 px-4 py-3 border-r border-white/10">Started</div>
          <div className="col-span-2 px-4 py-3 border-r border-white/10">Updated</div>
          <div className="col-span-1 px-4 py-3">Open</div>
        </div>
        {loading ? (
          <div className="flex items-center justify-center py-16 text-white/70">
            <Loader2 className="w-5 h-5 animate-spin mr-2" /> Loading flows...
          </div>
        ) : error ? (
          <div className="px-4 py-6 text-red-400">{error}</div>
        ) : filtered.length === 0 ? (
          <div className="px-4 py-6 text-white/70">No flows found.</div>
        ) : (
          <div className="divide-y divide-white/10">
            {filtered.map((r) => {
              const name = r.is_guest ? (r.guest_name || 'Guest') : (r.profiles?.full_name || 'Unknown')
              const email = r.is_guest ? (r.guest_email || '-') : (r.profiles?.email || '-')
              const status = r._computedStatus as string
              const updatedTs = (r.last_activity_at || r.updated_at || r.created_at) as string | null
              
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
              
              // Get analysis name or fallback to date
              const analysisName = r.name || `Analysis ${new Date(r.created_at).toLocaleDateString('nl-NL', { day: '2-digit', month: '2-digit', year: 'numeric' })}`
              
              return (
                <div key={r.id} className="grid grid-cols-12 text-white">
                  <div className="col-span-1 px-4 py-3 border-r border-white/10 flex items-center">
                    <input
                      type="checkbox"
                      checked={selectedIds.has(r.id)}
                      onChange={(e) => {
                        e.stopPropagation()
                        handleToggleSelect(r.id)
                      }}
                      onClick={(e) => e.stopPropagation()}
                      className="w-4 h-4 text-gold border-white/30 rounded focus:ring-gold cursor-pointer"
                    />
                  </div>
                  <div className="col-span-2 px-4 py-3 border-r border-white/10">
                    <div className="font-semibold text-gold truncate" title={analysisName}>
                      {analysisName}
                    </div>
                  </div>
                  <div className="col-span-2 px-4 py-3 border-r border-white/10">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-full bg-gradient-to-br from-gold to-gold-dark flex items-center justify-center text-navy-darker">
                        <User className="w-4 h-4" />
                      </div>
                      <div>
                        <div className="font-semibold">{name}</div>
                        <div className="text-white/60 text-sm">{email}</div>
                      </div>
                    </div>
                  </div>
                  <div className="col-span-1 px-4 py-3 border-r border-white/10">
                    <span className={`inline-flex items-center gap-1 px-2 py-1 rounded-md text-xs font-semibold ${
                      status === 'completed'
                        ? 'bg-green-500/20 text-green-300'
                        : status === 'in_progress'
                          ? 'bg-yellow-500/20 text-yellow-300'
                          : 'bg-white/10 text-white/70'
                    }`}>
                      {status === 'completed' ? <CheckCircle2 className="w-3 h-3" /> : <Clock className="w-3 h-3" />}
                      <span className="hidden sm:inline">{status.replace('_', ' ')}</span>
                    </span>
                  </div>
                  <div className="col-span-1 px-4 py-3 border-r border-white/10">
                    <div className="flex items-center gap-2">
                      <div className="w-full h-2 rounded-full bg-white/10 overflow-hidden">
                        <div className="h-full bg-gradient-to-r from-gold to-gold-light" style={{ width: `${Math.min(100, Math.max(0, r.progress_percent ?? 0))}%` }} />
                      </div>
                      <span className="text-white/70 text-xs whitespace-nowrap">{Math.round(r.progress_percent ?? 0)}%</span>
                    </div>
                  </div>
                  <div className="col-span-2 px-4 py-3 border-r border-white/10 text-white/70 text-sm">
                    {formatTime(r.created_at)}
                  </div>
                  <div className="col-span-2 px-4 py-3 border-r border-white/10 text-white/70 text-sm">
                    {formatTime(updatedTs)}
                  </div>
                  <div className="col-span-1 px-4 py-3">
                    <Link href={`/dashboard/flows/${r.id}`} className="px-3 py-1.5 rounded-md text-sm bg-gradient-to-r from-gold to-gold-light text-navy-darker font-semibold">
                      Open
                    </Link>
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}

