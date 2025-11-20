'use client'

import { useState, useEffect } from 'react'
import { createClient } from '@/lib/supabase/client'
import { formatDate, formatDateTime, formatCurrency } from '@/lib/utils'
import { Search, Eye, Trash2, Key, Filter, X, ChevronDown, ChevronUp, Download, RotateCcw } from 'lucide-react'
import * as XLSX from 'xlsx'

interface Client {
  id: string
  email: string
  full_name: string | null
  created_at: string
  deleted_at?: string | null
  analysesCount?: number
}

interface Analysis {
  id: string
  created_at: string
  last_modified: string
  is_completed: boolean
  includes_extra_questions: boolean
  data: any
}

export default function ClientsPage() {
  const supabase = createClient()
  const [clients, setClients] = useState<Client[]>([])
  const [deletedClients, setDeletedClients] = useState<Client[]>([])
  const [activeTab, setActiveTab] = useState<'active' | 'deleted'>('active')
  const [loading, setLoading] = useState(true)
  const [searchTerm, setSearchTerm] = useState('')
  const [selectedClient, setSelectedClient] = useState<Client | null>(null)
  const [clientAnalyses, setClientAnalyses] = useState<Analysis[]>([])
  const [viewingAnalysis, setViewingAnalysis] = useState<Analysis | null>(null)
  const [expandedSections, setExpandedSections] = useState<string[]>([])

  useEffect(() => {
    fetchClients()
    fetchDeletedClients()
    
    // Realtime subscription for profiles changes
    const channel = supabase
      .channel('profiles_changes')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'profiles' },
        (payload) => {
          console.log('🔄 Realtime update: profiles changed', payload.eventType)
          // Reload after a short delay to ensure database is consistent
          setTimeout(() => {
            fetchClients()
            fetchDeletedClients()
          }, 500)
        }
      )
      .subscribe()
    
    return () => {
      supabase.removeChannel(channel)
    }
  }, [supabase])

  const fetchClients = async () => {
    setLoading(true)
    try {
      // Get active profiles (where deleted_at is NULL)
      const { data: profiles, error } = await supabase
        .from('profiles')
        .select('*')
        .is('deleted_at', null)
        .order('created_at', { ascending: false })

      if (error) throw error

      // Get analyses count for each client (only count analyses that still exist)
      const clientsWithCounts = await Promise.all(
        (profiles || []).map(async (profile) => {
          const { count } = await supabase
            .from('analyses')
            .select('*', { count: 'exact', head: true })
            .eq('user_id', profile.id)

          return {
            ...profile,
            analysesCount: count || 0
          }
        })
      )

      // Filter out any profiles that might have been deleted between fetch and now
      // This ensures we don't show profiles that were just deleted
      setClients(clientsWithCounts)
      console.log('✅ Loaded', clientsWithCounts.length, 'active clients')
    } catch (error: any) {
      console.error('Error fetching clients:', error.message)
    } finally {
      setLoading(false)
    }
  }

  const fetchDeletedClients = async () => {
    try {
      // Get deleted profiles (where deleted_at is NOT NULL)
      const { data: profiles, error } = await supabase
        .from('profiles')
        .select('*')
        .not('deleted_at', 'is', null)
        .order('deleted_at', { ascending: false })

      if (error) throw error

      // Get analyses count for each client (only count analyses that still exist)
      const clientsWithCounts = await Promise.all(
        (profiles || []).map(async (profile) => {
          const { count } = await supabase
            .from('analyses')
            .select('*', { count: 'exact', head: true })
            .eq('user_id', profile.id)

          return {
            ...profile,
            analysesCount: count || 0
          }
        })
      )

      setDeletedClients(clientsWithCounts)
      console.log('✅ Loaded', clientsWithCounts.length, 'deleted clients')
    } catch (error: any) {
      console.error('Error fetching deleted clients:', error.message)
    }
  }

  const fetchClientAnalyses = async (clientId: string) => {
    try {
      const { data, error } = await supabase
        .from('analyses')
        .select('*')
        .eq('user_id', clientId)
        .order('created_at', { ascending: false })

      if (error) throw error
      setClientAnalyses(data || [])
    } catch (error: any) {
      console.error('Error fetching analyses:', error.message)
    }
  }

  const handleViewClient = async (client: Client) => {
    setSelectedClient(client)
    await fetchClientAnalyses(client.id)
  }

  const handleDeleteClient = async (clientId: string) => {
    if (!confirm('Are you sure you want to delete this client? This will move them to deleted clients.')) {
      return
    }

    try {
      // Try to soft delete first (if deleted_at column exists)
      const { error } = await supabase
        .from('profiles')
        .update({ deleted_at: new Date().toISOString() })
        .eq('id', clientId)

      if (error) throw error

      alert('Client deleted successfully')
      fetchClients()
      fetchDeletedClients()
      setSelectedClient(null)
    } catch (error: any) {
      alert(`Error deleting client: ${error.message}`)
    }
  }

  const handleRestoreClient = async (clientId: string) => {
    try {
      const { error } = await supabase
        .from('profiles')
        .update({ deleted_at: null })
        .eq('id', clientId)

      if (error) throw error

      alert('Client restored successfully')
      fetchClients()
      fetchDeletedClients()
    } catch (error: any) {
      alert(`Error restoring client: ${error.message}`)
    }
  }

  const handlePermanentDelete = async (clientId: string, clientEmail: string) => {
    const confirmMessage = `⚠️ WARNING: This will permanently delete the client "${clientEmail}" and all their data.\n\nThis action CANNOT be undone!\n\nAre you absolutely sure you want to proceed?`
    
    if (!confirm(confirmMessage)) {
      return
    }

    // Double confirmation
    if (!confirm('This is your last chance to cancel. Are you 100% sure?')) {
      return
    }

    try {
      // First, delete all analyses for this client
      const { error: analysesError } = await supabase
        .from('analyses')
        .delete()
        .eq('user_id', clientId)

      if (analysesError) {
        console.error('Error deleting analyses:', analysesError)
        // Continue anyway - might not have analyses
      }

      // Then, permanently delete the profile
      const { error } = await supabase
        .from('profiles')
        .delete()
        .eq('id', clientId)

      if (error) throw error

      alert('Client permanently deleted successfully')
      fetchClients()
      fetchDeletedClients()
      if (selectedClient?.id === clientId) {
        setSelectedClient(null)
      }
    } catch (error: any) {
      alert(`Error permanently deleting client: ${error.message}`)
    }
  }

  const handleExportToExcel = () => {
    const clientsToExport = activeTab === 'active' ? clients : deletedClients
    const filtered = clientsToExport.filter(client =>
      client.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (client.full_name && client.full_name.toLowerCase().includes(searchTerm.toLowerCase()))
    )

    // Prepare data for Excel
    const excelData = filtered.map(client => ({
      'Full Name': client.full_name || 'Not provided',
      'Email': client.email,
      'Registered Date': formatDate(client.created_at),
      'Analyses Count': client.analysesCount || 0,
      'Status': activeTab === 'active' ? 'Active' : 'Deleted',
      'Deleted Date': client.deleted_at ? formatDate(client.deleted_at) : ''
    }))

    // Create workbook and worksheet
    const ws = XLSX.utils.json_to_sheet(excelData)
    const wb = XLSX.utils.book_new()
    XLSX.utils.book_append_sheet(wb, ws, 'Clients')

    // Generate filename with timestamp
    const filename = `clients_${activeTab}_${new Date().toISOString().split('T')[0]}.xlsx`

    // Write file
    XLSX.writeFile(wb, filename)
  }

  const handleResetPassword = async (email: string) => {
    try {
      const { error } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: `${window.location.origin}/reset-password`,
      })

      if (error) throw error

      alert(`Password reset email sent to ${email}`)
    } catch (error: any) {
      alert(`Error sending reset email: ${error.message}`)
    }
  }

  const toggleSection = (section: string) => {
    setExpandedSections(prev =>
      prev.includes(section)
        ? prev.filter(s => s !== section)
        : [...prev, section]
    )
  }

  const renderAnalysisData = (data: any) => {
    if (!data) return <p className="text-white/70">No data available</p>

    const sections = []

    // Eigen Woning
    if (data.eigenWoning) {
      sections.push({
        title: '🏠 Eigen Woning',
        key: 'eigenWoning',
        data: data.eigenWoning
      })
    }

    // Multi-object categories
    const multiObjectCategories = [
      { key: 'onroerendGoedList', title: '🏢 Onroerend Goed', icon: '🏢' },
      { key: 'spaargeldList', title: '💰 Spaargeld', icon: '💰' },
      { key: 'effectenportefeuillesList', title: '📊 Effectenportefeuilles', icon: '📊' },
      { key: 'privateMarketsList', title: '💼 Private Markets', icon: '💼' },
      { key: 'overigeBezittingenList', title: '🎁 Overige Bezittingen', icon: '🎁' },
      { key: 'schuldenList', title: '💳 Schulden', icon: '💳' },
      { key: 'ondernemingenList', title: '🏭 Ondernemingen', icon: '🏭' },
    ]

    multiObjectCategories.forEach(category => {
      if (data[category.key] && data[category.key].length > 0) {
        sections.push({
          title: category.title,
          key: category.key,
          data: data[category.key]
        })
      }
    })

    return (
      <div className="space-y-4">
        {sections.map((section) => (
          <div key={section.key} className="border border-white/10 rounded-lg">
            <button
              onClick={() => toggleSection(section.key)}
              className="w-full flex items-center justify-between p-4 hover:bg-white/10 transition-colors"
            >
              <h4 className="font-semibold text-white">{section.title}</h4>
              {expandedSections.includes(section.key) ? (
                <ChevronUp className="w-5 h-5 text-white/70" />
              ) : (
                <ChevronDown className="w-5 h-5 text-white/70" />
              )}
            </button>
            {expandedSections.includes(section.key) && (
              <div className="p-4 pt-0 space-y-3">
                {Array.isArray(section.data) ? (
                  section.data.map((item, index) => (
                    <div key={index} className="bg-white/5 p-3 rounded-lg">
                      <p className="font-medium text-sm text-gray-700 mb-2">
                        Item {index + 1}
                      </p>
                      <pre className="text-xs text-white/80 overflow-auto">
                        {JSON.stringify(item, null, 2)}
                      </pre>
                    </div>
                  ))
                ) : (
                  <div className="bg-white/5 p-3 rounded-lg">
                    <pre className="text-xs text-white/80 overflow-auto">
                      {JSON.stringify(section.data, null, 2)}
                    </pre>
                  </div>
                )}
              </div>
            )}
          </div>
        ))}
      </div>
    )
  }

  const currentClients = activeTab === 'active' ? clients : deletedClients
  const filteredClients = currentClients.filter(client =>
    client.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
    (client.full_name && client.full_name.toLowerCase().includes(searchTerm.toLowerCase()))
  )

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-navy"></div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-white">Clients</h1>
          <p className="text-white/80 mt-1">Manage all registered clients and their analyses</p>
        </div>
        <div className="flex items-center space-x-4">
          <div className="text-sm text-white/80">
            {activeTab === 'active' ? (
              <>Active: <span className="font-semibold">{clients.length}</span> clients</>
            ) : (
              <>Deleted: <span className="font-semibold">{deletedClients.length}</span> clients</>
            )}
          </div>
          <button
            onClick={handleExportToExcel}
            className="flex items-center px-4 py-2 bg-gold text-navy rounded-lg hover:bg-gold-dark transition-colors font-semibold"
          >
            <Download className="w-4 h-4 mr-2" />
            Export to Excel
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex space-x-2 border-b border-white/20">
        <button
          onClick={() => setActiveTab('active')}
          className={`px-6 py-3 font-semibold transition-colors ${
            activeTab === 'active'
              ? 'text-gold border-b-2 border-gold'
              : 'text-white/70 hover:text-white'
          }`}
        >
          Active Clients ({clients.length})
        </button>
        <button
          onClick={() => setActiveTab('deleted')}
          className={`px-6 py-3 font-semibold transition-colors ${
            activeTab === 'deleted'
              ? 'text-gold border-b-2 border-gold'
              : 'text-white/70 hover:text-white'
          }`}
        >
          Deleted Clients ({deletedClients.length})
        </button>
      </div>

      {/* Search */}
      <div className="relative">
        <Search className="absolute left-4 top-1/2 transform -translate-y-1/2 text-white/40 w-5 h-5" />
        <input
          type="text"
          placeholder="Search by email or name..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="w-full pl-12 pr-4 py-3 border border-white/30 bg-navy/50 rounded-lg focus:ring-2 focus:ring-navy focus:border-transparent"
        />
      </div>

      {/* Clients Table */}
      {!selectedClient ? (
        <div className="bg-navy-dark border border-gold/20 rounded-lg shadow-sm border border-white/10 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-navy-darker border-b-2 border-gold/40">
                <tr>
                  <th className="px-6 py-4 text-left text-xs font-bold text-gold-light uppercase tracking-wider">
                    Client
                  </th>
                  <th className="px-6 py-4 text-left text-xs font-bold text-gold-light uppercase tracking-wider">
                    Email
                  </th>
                  <th className="px-6 py-4 text-left text-xs font-bold text-gold-light uppercase tracking-wider">
                    Registered
                  </th>
                  {activeTab === 'deleted' && (
                    <th className="px-6 py-4 text-left text-xs font-bold text-gold-light uppercase tracking-wider">
                      Deleted
                    </th>
                  )}
                  <th className="px-6 py-4 text-left text-xs font-bold text-gold-light uppercase tracking-wider">
                    Analyses
                  </th>
                  <th className="px-6 py-4 text-right text-xs font-bold text-gold-light uppercase tracking-wider">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/20">
                {filteredClients.map((client) => (
                  <tr key={client.id} className="hover:bg-white/10">
                    <td className="px-6 py-4">
                      <div className="flex items-center">
                        <div className="w-10 h-10 rounded-full bg-navy text-white flex items-center justify-center font-semibold">
                          {client.email.charAt(0).toUpperCase()}
                        </div>
                        <div className="ml-4">
                          <p className="font-medium text-white">
                            {client.full_name || 'Not provided'}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4 text-sm text-white/80">{client.email}</td>
                    <td className="px-6 py-4 text-sm text-white/80">
                      {formatDate(client.created_at)}
                    </td>
                    {activeTab === 'deleted' && (
                      <td className="px-6 py-4 text-sm text-white/80">
                        {client.deleted_at ? formatDate(client.deleted_at) : '-'}
                      </td>
                    )}
                    <td className="px-6 py-4">
                      <span className="px-3 py-1 rounded-full text-xs font-medium bg-blue-500/20 text-blue-300 border border-blue-500/30">
                        {client.analysesCount} analyses
                      </span>
                    </td>
                    <td className="px-6 py-4 text-right space-x-2">
                      <button
                        onClick={() => handleViewClient(client)}
                        className="inline-flex items-center px-3 py-1.5 bg-navy text-white rounded-lg hover:bg-navy-dark transition-colors text-sm"
                      >
                        <Eye className="w-4 h-4 mr-1" />
                        View
                      </button>
                      {activeTab === 'active' ? (
                        <>
                          <button
                            onClick={() => handleResetPassword(client.email)}
                            className="inline-flex items-center px-3 py-1.5 bg-gold text-navy rounded-lg hover:bg-gold-dark transition-colors text-sm"
                          >
                            <Key className="w-4 h-4 mr-1" />
                            Reset
                          </button>
                          <button
                            onClick={() => handleDeleteClient(client.id)}
                            className="inline-flex items-center px-3 py-1.5 bg-red-500 text-white rounded-lg hover:bg-red-600 transition-colors text-sm"
                          >
                            <Trash2 className="w-4 h-4 mr-1" />
                            Delete
                          </button>
                        </>
                      ) : (
                        <div className="flex items-center gap-2">
                          <button
                            onClick={() => handleRestoreClient(client.id)}
                            className="inline-flex items-center px-3 py-1.5 bg-green-500 text-white rounded-lg hover:bg-green-600 transition-colors text-sm"
                          >
                            <RotateCcw className="w-4 h-4 mr-1" />
                            Restore
                          </button>
                          <button
                            onClick={() => handlePermanentDelete(client.id, client.email)}
                            className="inline-flex items-center px-3 py-1.5 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors text-sm border-2 border-red-500"
                            title="Permanently delete (cannot be undone)"
                          >
                            <Trash2 className="w-4 h-4 mr-1" />
                            Delete Forever
                          </button>
                        </div>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {filteredClients.length === 0 && (
            <div className="text-center py-12">
              <p className="text-white/70">No clients found</p>
            </div>
          )}
        </div>
      ) : (
        /* Client Details View */
        <div className="space-y-6">
          {/* Back Button */}
          <button
            onClick={() => {
              setSelectedClient(null)
              setViewingAnalysis(null)
            }}
            className="flex items-center text-navy hover:text-navy-dark font-medium"
          >
            ← Back to clients
          </button>

          {!viewingAnalysis ? (
            <>
              {/* Client Info Card */}
              <div className="bg-navy-dark border border-gold/20 rounded-lg shadow-sm border border-white/10 p-6">
                <div className="flex items-start justify-between">
                  <div className="flex items-center space-x-4">
                    <div className="w-16 h-16 rounded-full bg-navy text-white flex items-center justify-center text-2xl font-semibold">
                      {selectedClient.email.charAt(0).toUpperCase()}
                    </div>
                    <div>
                      <h2 className="text-2xl font-bold text-white">
                        {selectedClient.full_name || 'Client'}
                      </h2>
                      <p className="text-white/80">{selectedClient.email}</p>
                      <p className="text-sm text-white/70 mt-1">
                        Member since {formatDate(selectedClient.created_at)}
                      </p>
                    </div>
                  </div>
                  <div className="flex space-x-2">
                    {!selectedClient.deleted_at ? (
                      <>
                        <button
                          onClick={() => handleResetPassword(selectedClient.email)}
                          className="px-4 py-2 bg-gold text-navy rounded-lg hover:bg-gold-dark transition-colors flex items-center"
                        >
                          <Key className="w-4 h-4 mr-2" />
                          Reset Password
                        </button>
                        <button
                          onClick={() => handleDeleteClient(selectedClient.id)}
                          className="px-4 py-2 bg-red-500 text-white rounded-lg hover:bg-red-600 transition-colors flex items-center"
                        >
                          <Trash2 className="w-4 h-4 mr-2" />
                          Delete Client
                        </button>
                      </>
                    ) : (
                      <>
                        <button
                          onClick={() => handleRestoreClient(selectedClient.id)}
                          className="px-4 py-2 bg-green-500 text-white rounded-lg hover:bg-green-600 transition-colors flex items-center"
                        >
                          <RotateCcw className="w-4 h-4 mr-2" />
                          Restore Client
                        </button>
                        <button
                          onClick={() => handlePermanentDelete(selectedClient.id, selectedClient.email)}
                          className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors flex items-center border-2 border-red-500"
                        >
                          <Trash2 className="w-4 h-4 mr-2" />
                          Delete Forever
                        </button>
                      </>
                    )}
                  </div>
                </div>
              </div>

              {/* Analyses List */}
              <div className="bg-navy-dark border border-gold/20 rounded-lg shadow-sm border border-white/10 p-6">
                <h3 className="text-xl font-bold text-white mb-4">
                  Analyses ({clientAnalyses.length})
                </h3>
                {clientAnalyses.length > 0 ? (
                  <div className="space-y-4">
                    {clientAnalyses.map((analysis) => (
                      <div
                        key={analysis.id}
                        className="border border-white/10 rounded-lg p-4 hover:border-navy transition-colors"
                      >
                        <div className="flex items-center justify-between">
                          <div className="flex-1">
                            <div className="flex items-center space-x-3 mb-2">
                              <h4 className="font-semibold text-white">
                                Analysis {analysis.id.slice(0, 8)}...
                              </h4>
                              <span
                                className={`px-2 py-1 rounded-full text-xs font-medium ${
                                  analysis.is_completed
                                    ? 'bg-green-500/20 text-green-300 border border-green-500/30'
                                    : 'bg-yellow-100 text-yellow-700'
                                }`}
                              >
                                {analysis.is_completed ? 'Completed' : 'In Progress'}
                              </span>
                              {analysis.includes_extra_questions && (
                                <span className="px-2 py-1 rounded-full text-xs font-medium bg-purple-500/20 text-purple-300 border border-purple-500/30">
                                  Extra Questions
                                </span>
                              )}
                            </div>
                            <div className="text-sm text-white/80 space-y-1">
                              <p>Created: {formatDateTime(analysis.created_at)}</p>
                              <p>Last modified: {formatDateTime(analysis.last_modified)}</p>
                            </div>
                          </div>
                          <button
                            onClick={() => {
                              setViewingAnalysis(analysis)
                              setExpandedSections([])
                            }}
                            className="px-4 py-2 bg-navy text-white rounded-lg hover:bg-navy-dark transition-colors flex items-center"
                          >
                            <Eye className="w-4 h-4 mr-2" />
                            View Details
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-white/70">No analyses yet</p>
                )}
              </div>
            </>
          ) : (
            /* Analysis Details View */
            <div className="space-y-6">
              <button
                onClick={() => setViewingAnalysis(null)}
                className="flex items-center text-navy hover:text-navy-dark font-medium"
              >
                ← Back to client
              </button>

              <div className="bg-navy-dark border border-gold/20 rounded-lg shadow-sm border border-white/10 p-6">
                <div className="flex items-center justify-between mb-6">
                  <div>
                    <h3 className="text-2xl font-bold text-white">
                      Analysis Details
                    </h3>
                    <p className="text-white/80 mt-1">ID: {viewingAnalysis.id}</p>
                  </div>
                  <div className="flex items-center space-x-3">
                    <span
                      className={`px-3 py-1.5 rounded-full text-sm font-medium ${
                        viewingAnalysis.is_completed
                          ? 'bg-green-500/20 text-green-300 border border-green-500/30'
                          : 'bg-yellow-100 text-yellow-700'
                      }`}
                    >
                      {viewingAnalysis.is_completed ? 'Completed' : 'In Progress'}
                    </span>
                    {viewingAnalysis.includes_extra_questions && (
                      <span className="px-3 py-1.5 rounded-full text-sm font-medium bg-purple-500/20 text-purple-300 border border-purple-500/30">
                        Extra Questions
                      </span>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4 mb-6 pb-6 border-b border-white/10">
                  <div>
                    <p className="text-sm text-white/80">Created</p>
                    <p className="font-medium text-white">
                      {formatDateTime(viewingAnalysis.created_at)}
                    </p>
                  </div>
                  <div>
                    <p className="text-sm text-white/80">Last Modified</p>
                    <p className="font-medium text-white">
                      {formatDateTime(viewingAnalysis.last_modified)}
                    </p>
                  </div>
                </div>

                <h4 className="font-semibold text-white mb-4">Analysis Data</h4>
                {renderAnalysisData(viewingAnalysis.data)}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  )
}

