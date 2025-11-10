'use client'

import { useState, useEffect } from 'react'
import { createClient } from '@/lib/supabase/client'
import { Users, MessageSquare, FileSpreadsheet, TrendingUp, Activity, Clock } from 'lucide-react'

interface Stats {
  totalClients: number
  totalQuestions: number
  totalMappings: number
  completedAnalyses: number
}

export default function DashboardPage() {
  const supabase = createClient()
  const [stats, setStats] = useState<Stats>({
    totalClients: 0,
    totalQuestions: 0,
    totalMappings: 0,
    completedAnalyses: 0,
  })
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetchStats()
    const ch = supabase
      .channel('dashboard_counts')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'analyses' }, fetchStats)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'profiles' }, fetchStats)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'questions' }, fetchStats)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'pwn_mappings' }, fetchStats)
      .subscribe()
    return () => { supabase.removeChannel(ch) }
  }, [])

  const fetchStats = async () => {
    setLoading(true)
    try {
      const [clients, questions, mappings, analyses] = await Promise.all([
        supabase.from('profiles').select('*', { count: 'exact', head: true }),
        supabase.from('questions').select('*', { count: 'exact', head: true }),
        supabase.from('pwn_mappings').select('*', { count: 'exact', head: true }),
        // Use legacy is_completed for compatibility (no completed_at requirement)
        supabase.from('analyses').select('id, is_completed', { count: 'exact' }),
      ])

      // Compute completed count client-side for compatibility
      let completedCount = 0
      if ((analyses as any).data) {
        const rows = (analyses as any).data as Array<{ is_completed?: boolean | null }>
        completedCount = rows.filter(r => (r.is_completed === true)).length
      } else {
        completedCount = (analyses as any).count || 0
      }

      setStats({
        totalClients: clients.count || 0,
        totalQuestions: questions.count || 0,
        totalMappings: mappings.count || 0,
        completedAnalyses: completedCount,
      })
    } catch (error: any) {
      console.error('Error fetching stats:', error.message)
    } finally {
      setLoading(false)
    }
  }

  const statCards = [
    {
      title: 'Total Clients',
      value: stats.totalClients,
      icon: Users,
      color: 'from-blue-500 to-blue-600',
      bgColor: 'bg-blue-500/10',
      borderColor: 'border-blue-500/30',
    },
    {
      title: 'Questions',
      value: stats.totalQuestions,
      icon: MessageSquare,
      color: 'from-purple-500 to-purple-600',
      bgColor: 'bg-purple-500/10',
      borderColor: 'border-purple-500/30',
    },
    {
      title: 'PWN Mappings',
      value: stats.totalMappings,
      icon: FileSpreadsheet,
      color: 'from-green-500 to-green-600',
      bgColor: 'bg-green-500/10',
      borderColor: 'border-green-500/30',
    },
    {
      title: 'Completed Analyses',
      value: stats.completedAnalyses,
      icon: TrendingUp,
      color: 'from-gold to-gold-light',
      bgColor: 'bg-gold/10',
      borderColor: 'border-gold/30',
    },
  ]

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div>
        <h1 className="text-3xl font-bold text-white">Dashboard</h1>
        <p className="text-white/70 mt-2 text-lg">Welcome to Aureus 360 Admin Panel</p>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {statCards.map((card, index) => (
          <div
            key={index}
            className={`relative overflow-hidden rounded-xl border ${card.borderColor} ${card.bgColor} backdrop-blur-sm p-6 shadow-lg hover:shadow-xl transition-all duration-300 hover:scale-105`}
          >
            <div className="flex items-center justify-between mb-4">
              <div className={`p-3 rounded-lg bg-gradient-to-br ${card.color} shadow-lg`}>
                <card.icon className="w-6 h-6 text-white" />
              </div>
              <Activity className="w-5 h-5 text-white/40" />
            </div>
            <div>
              <p className="text-white/70 text-sm font-medium mb-1">{card.title}</p>
              <p className="text-3xl font-bold text-white">
                {loading ? '...' : card.value}
              </p>
            </div>
            <div className={`absolute bottom-0 right-0 w-32 h-32 bg-gradient-to-br ${card.color} opacity-10 rounded-full blur-2xl transform translate-x-1/2 translate-y-1/2`}></div>
          </div>
        ))}
      </div>

      {/* Quick Actions */}
      <div className="bg-navy-dark/80 backdrop-blur-sm rounded-xl border border-white/10 p-6 shadow-lg">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h2 className="text-xl font-bold text-white">Quick Actions</h2>
            <p className="text-white/60 mt-1">Common administrative tasks</p>
          </div>
          <Clock className="w-6 h-6 text-gold" />
        </div>
        
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <a
            href="/dashboard/clients"
            className="group p-5 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 hover:border-gold/30 transition-all duration-300 hover:shadow-lg"
          >
            <div className="flex items-center space-x-4">
              <div className="p-3 rounded-lg bg-gradient-to-br from-blue-500 to-blue-600 shadow-lg group-hover:shadow-xl group-hover:scale-110 transition-all">
                <Users className="w-6 h-6 text-white" />
              </div>
              <div>
                <h3 className="font-semibold text-white mb-1">Manage Clients</h3>
                <p className="text-sm text-white/60">View and edit client profiles</p>
              </div>
            </div>
          </a>

          <a
            href="/dashboard/questions"
            className="group p-5 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 hover:border-gold/30 transition-all duration-300 hover:shadow-lg"
          >
            <div className="flex items-center space-x-4">
              <div className="p-3 rounded-lg bg-gradient-to-br from-purple-500 to-purple-600 shadow-lg group-hover:shadow-xl group-hover:scale-110 transition-all">
                <MessageSquare className="w-6 h-6 text-white" />
              </div>
              <div>
                <h3 className="font-semibold text-white mb-1">Build Questions</h3>
                <p className="text-sm text-white/60">Create and edit questions</p>
              </div>
            </div>
          </a>

          <a
            href="/dashboard/pwn/mapping"
            className="group p-5 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 hover:border-gold/30 transition-all duration-300 hover:shadow-lg"
          >
            <div className="flex items-center space-x-4">
              <div className="p-3 rounded-lg bg-gradient-to-br from-gold to-gold-dark shadow-lg group-hover:shadow-xl group-hover:scale-110 transition-all">
                <FileSpreadsheet className="w-6 h-6 text-navy-darker" />
              </div>
              <div>
                <h3 className="font-semibold text-white mb-1">PWN Mapping</h3>
                <p className="text-sm text-white/60">Map questions to Excel</p>
              </div>
            </div>
          </a>
        </div>
      </div>

      {/* System Status */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-navy-dark/80 backdrop-blur-sm rounded-xl border border-white/10 p-6 shadow-lg">
          <h3 className="text-lg font-bold text-white mb-4">System Status</h3>
          <div className="space-y-3">
            <div className="flex items-center justify-between p-3 rounded-lg bg-white/5">
              <span className="text-white/80">Database Connection</span>
              <span className="flex items-center space-x-2">
                <span className="w-2 h-2 bg-green-500 rounded-full animate-pulse shadow-lg shadow-green-500/50"></span>
                <span className="text-sm font-semibold text-green-400">Online</span>
              </span>
            </div>
            <div className="flex items-center justify-between p-3 rounded-lg bg-white/5">
              <span className="text-white/80">PWN Excel Service</span>
              <span className="flex items-center space-x-2">
                <span className="w-2 h-2 bg-green-500 rounded-full animate-pulse shadow-lg shadow-green-500/50"></span>
                <span className="text-sm font-semibold text-green-400">Active</span>
              </span>
            </div>
            <div className="flex items-center justify-between p-3 rounded-lg bg-white/5">
              <span className="text-white/80">Authentication</span>
              <span className="flex items-center space-x-2">
                <span className="w-2 h-2 bg-green-500 rounded-full animate-pulse shadow-lg shadow-green-500/50"></span>
                <span className="text-sm font-semibold text-green-400">Operational</span>
              </span>
            </div>
          </div>
        </div>

        <div className="bg-navy-dark/80 backdrop-blur-sm rounded-xl border border-white/10 p-6 shadow-lg">
          <h3 className="text-lg font-bold text-white mb-4">Recent Activity</h3>
          <div className="space-y-3">
            <div className="flex items-start space-x-3 p-3 rounded-lg bg-white/5">
              <div className="w-2 h-2 bg-gold rounded-full mt-2"></div>
              <div className="flex-1">
                <p className="text-sm text-white font-medium">Question updated</p>
                <p className="text-xs text-white/50 mt-1">2 minutes ago</p>
              </div>
            </div>
            <div className="flex items-start space-x-3 p-3 rounded-lg bg-white/5">
              <div className="w-2 h-2 bg-blue-400 rounded-full mt-2"></div>
              <div className="flex-1">
                <p className="text-sm text-white font-medium">New client registered</p>
                <p className="text-xs text-white/50 mt-1">1 hour ago</p>
              </div>
            </div>
            <div className="flex items-start space-x-3 p-3 rounded-lg bg-white/5">
              <div className="w-2 h-2 bg-green-400 rounded-full mt-2"></div>
              <div className="flex-1">
                <p className="text-sm text-white font-medium">PWN mapping created</p>
                <p className="text-xs text-white/50 mt-1">3 hours ago</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
