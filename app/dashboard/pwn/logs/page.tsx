'use client'

import { useState, useEffect } from 'react'
import { createClient } from '@/lib/supabase/client'
import { formatDateTime } from '@/lib/utils'
import { Search, Filter, RefreshCw, AlertCircle, CheckCircle, Info, AlertTriangle, ExternalLink, FileSpreadsheet, Download, X } from 'lucide-react'

interface PWNLog {
  id: string
  analysis_id: string | null
  user_id: string | null
  log_type: string
  action: string
  message: string
  details: any
  duration_ms: number | null
  status_code: number | null
  created_at: string
}

interface SharePointFile {
  name: string
  id: string
  size: number
  modified: string
  webUrl: string
  isFolder?: boolean
}

interface SharePointFolder {
  name: string
  id: string
  modified: string
  webUrl: string
  path: string
}

const LOG_TYPE_ICONS = {
  info: Info,
  success: CheckCircle,
  warning: AlertTriangle,
  error: AlertCircle,
}

const LOG_TYPE_COLORS = {
  info: 'bg-blue-500/20 text-blue-300 border border-blue-500/30',
  success: 'bg-green-500/20 text-green-300 border border-green-500/30',
  warning: 'bg-yellow-100 text-yellow-700',
  error: 'bg-red-500/20 text-red-300 border border-red-500/30',
}

export default function PWNLogsPage() {
  const supabase = createClient()
  const [logs, setLogs] = useState<PWNLog[]>([])
  const [loading, setLoading] = useState(true)
  const [searchTerm, setSearchTerm] = useState('')
  const [filterType, setFilterType] = useState<string>('all')
  const [autoRefresh, setAutoRefresh] = useState(true)
  const [expandedLog, setExpandedLog] = useState<string | null>(null)
  const [selectedAnalysisId, setSelectedAnalysisId] = useState<string | null>(null)
  const [sharePointFiles, setSharePointFiles] = useState<SharePointFile[]>([])
  const [sharePointFolders, setSharePointFolders] = useState<SharePointFolder[]>([])
  const [loadingFiles, setLoadingFiles] = useState(false)
  const [showFilesModal, setShowFilesModal] = useState(false)
  const [currentFolder, setCurrentFolder] = useState<string>('/PWN')
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    fetchLogs()

    // Set up real-time subscription
    const channel = supabase
      .channel('pwn_logs')
      .on('postgres_changes', 
        { event: 'INSERT', schema: 'public', table: 'pwn_logs' },
        (payload) => {
          setLogs(prev => [payload.new as PWNLog, ...prev])
        }
      )
      .subscribe()

    // Auto-refresh every 30 seconds
    const interval = autoRefresh ? setInterval(() => {
      fetchLogs()
    }, 30000) : null

    return () => {
      channel.unsubscribe()
      if (interval) clearInterval(interval)
    }
  }, [autoRefresh])

  const fetchLogs = async () => {
    try {
      setError(null)
      const { data, error } = await supabase
        .from('pwn_logs')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(500) // Increased limit to see more logs

      if (error) {
        console.error('Error fetching logs:', error)
        setError(`Failed to fetch logs: ${error.message}. ${error.details || ''}`)
        throw error
      }
      
      // Parse details if it's a string
      const parsedLogs = (data || []).map(log => ({
        ...log,
        details: typeof log.details === 'string' 
          ? (() => {
              try {
                return JSON.parse(log.details)
              } catch {
                return log.details
              }
            })()
          : log.details
      }))
      
      setLogs(parsedLogs)
      if (parsedLogs.length === 0) {
        setError('No logs found. Make sure the edge function has SUPABASE_SERVICE_ROLE_KEY set and is logging to the database.')
      }
    } catch (error: any) {
      console.error('Error fetching logs:', error.message)
      if (!error.message.includes('Failed to fetch')) {
        setError(`Error: ${error.message}`)
      }
    } finally {
      setLoading(false)
    }
  }

  const fetchSharePointFiles = async (folderPath: string = '/PWN') => {
    setLoadingFiles(true)
    try {
      const response = await fetch(`/api/pwn/list-files?folder=${encodeURIComponent(folderPath)}`, {
        method: 'GET',
      })

      if (!response.ok) {
        throw new Error('Failed to fetch SharePoint files')
      }

      const data = await response.json()
      setSharePointFiles(data.files || [])
      setSharePointFolders(data.folders || [])
      setCurrentFolder(folderPath)
    } catch (error: any) {
      console.error('Error fetching SharePoint files:', error)
      alert(`Error fetching files: ${error.message}`)
    } finally {
      setLoadingFiles(false)
    }
  }

  // Group logs by analysis_id
  const logsByAnalysis = logs.reduce((acc, log) => {
    if (log.analysis_id) {
      if (!acc[log.analysis_id]) {
        acc[log.analysis_id] = []
      }
      acc[log.analysis_id].push(log)
    }
    return acc
  }, {} as Record<string, PWNLog[]>)

  // Get analysis summary
  const getAnalysisSummary = (analysisId: string) => {
    const analysisLogs = logsByAnalysis[analysisId] || []
    const startLog = analysisLogs.find(l => l.action === 'pwn_calculation_start')
    const completeLog = analysisLogs.find(l => l.action === 'pwn_calculation_complete')
    const errorLog = analysisLogs.find(l => l.action === 'pwn_calculation_error')
    const excelCopyLog = analysisLogs.find(l => l.action === 'excel_save_copy' && l.log_type === 'success')
    
    return {
      startTime: startLog?.created_at,
      endTime: completeLog?.created_at || errorLog?.created_at,
      duration: completeLog?.duration_ms || errorLog?.duration_ms,
      status: errorLog ? 'error' : (completeLog ? 'success' : 'in_progress'),
      nettoTotaalVermogen: completeLog?.details?.netto_totaal_vermogen,
      excelCopyPath: excelCopyLog?.details?.file_path,
      totalLogs: analysisLogs.length,
    }
  }

  const filteredLogs = logs.filter(log => {
    const matchesSearch = log.message.toLowerCase().includes(searchTerm.toLowerCase()) ||
      log.action.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (log.analysis_id && log.analysis_id.toLowerCase().includes(searchTerm.toLowerCase()))
    const matchesFilter = filterType === 'all' || log.log_type === filterType
    const matchesAnalysis = !selectedAnalysisId || log.analysis_id === selectedAnalysisId
    return matchesSearch && matchesFilter && matchesAnalysis
  })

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
          <h1 className="text-3xl font-bold text-white">PWN Logs</h1>
          <p className="text-white/80 mt-1">Real-time logs from PWN integrations with full details</p>
        </div>
        <div className="flex items-center space-x-3">
          <button
            onClick={() => {
              setShowFilesModal(true)
              fetchSharePointFiles()
            }}
            className="flex items-center px-4 py-2 bg-gold text-navy rounded-lg hover:bg-gold-dark transition-colors font-semibold"
          >
            <FileSpreadsheet className="w-4 h-4 mr-2" />
            SharePoint Files
          </button>
          <label className="flex items-center space-x-2 cursor-pointer">
            <input
              type="checkbox"
              checked={autoRefresh}
              onChange={(e) => setAutoRefresh(e.target.checked)}
              className="w-4 h-4 text-navy border-white/20 rounded focus:ring-navy"
            />
            <span className="text-sm text-white/80">Auto-refresh</span>
          </label>
          <button
            onClick={fetchLogs}
            className="flex items-center px-4 py-2 bg-navy text-white rounded-lg hover:bg-navy-dark transition-colors"
          >
            <RefreshCw className="w-4 h-4 mr-2" />
            Refresh
          </button>
        </div>
      </div>

      {/* Analysis Filter */}
      {Object.keys(logsByAnalysis).length > 0 && (
        <div className="bg-navy-dark border border-gold/20 rounded-lg p-4">
          <div className="flex items-center justify-between mb-3">
            <h3 className="font-semibold text-white">Filter by Analysis</h3>
            {selectedAnalysisId && (
              <button
                onClick={() => setSelectedAnalysisId(null)}
                className="text-sm text-gold hover:text-gold-dark"
              >
                Clear Filter
              </button>
            )}
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {Object.keys(logsByAnalysis).map((analysisId) => {
              const summary = getAnalysisSummary(analysisId)
              return (
                <button
                  key={analysisId}
                  onClick={() => setSelectedAnalysisId(selectedAnalysisId === analysisId ? null : analysisId)}
                  className={`text-left p-3 rounded-lg border transition-colors ${
                    selectedAnalysisId === analysisId
                      ? 'bg-gold/20 border-gold text-white'
                      : 'bg-white/5 border-white/10 hover:bg-white/10 text-white/80'
                  }`}
                >
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-xs font-mono text-white/70">{analysisId.substring(0, 8)}...</span>
                    <span className={`text-xs px-2 py-0.5 rounded-full ${
                      summary.status === 'success' ? 'bg-green-500/20 text-green-300' :
                      summary.status === 'error' ? 'bg-red-500/20 text-red-300' :
                      'bg-yellow-500/20 text-yellow-300'
                    }`}>
                      {summary.status}
                    </span>
                  </div>
                  {summary.nettoTotaalVermogen && (
                    <div className="text-sm font-semibold text-white">
                      €{summary.nettoTotaalVermogen.toLocaleString()}
                    </div>
                  )}
                  <div className="text-xs text-white/60 mt-1">
                    {summary.totalLogs} logs • {summary.duration ? `${(summary.duration / 1000).toFixed(1)}s` : 'N/A'}
                  </div>
                </button>
              )
            })}
          </div>
        </div>
      )}

      {/* Error Message */}
      {error && (
        <div className="bg-red-500/20 border border-red-500/50 rounded-lg p-4">
          <div className="flex items-center space-x-2">
            <AlertCircle className="w-5 h-5 text-red-300" />
            <p className="text-red-300">{error}</p>
          </div>
        </div>
      )}

      {/* Filters */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="relative">
          <Search className="absolute left-4 top-1/2 transform -translate-y-1/2 text-white/40 w-5 h-5" />
          <input
            type="text"
            placeholder="Search logs..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-12 pr-4 py-3 border border-white/30 bg-navy/50 rounded-lg focus:ring-2 focus:ring-navy focus:border-transparent"
          />
        </div>
        <div className="flex items-center space-x-2">
          <Filter className="w-5 h-5 text-white/40" />
          <select
            value={filterType}
            onChange={(e) => setFilterType(e.target.value)}
            className="flex-1 px-4 py-3 border border-white/30 bg-navy/50 rounded-lg focus:ring-2 focus:ring-navy focus:border-transparent"
          >
            <option value="all">All Types</option>
            <option value="info">Info</option>
            <option value="success">Success</option>
            <option value="warning">Warning</option>
            <option value="error">Error</option>
          </select>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {['info', 'success', 'warning', 'error'].map((type) => {
          const count = logs.filter(log => log.log_type === type).length
          const Icon = LOG_TYPE_ICONS[type as keyof typeof LOG_TYPE_ICONS]
          return (
            <div key={type} className="bg-navy-dark/90 backdrop-blur-sm border border-white/10 rounded-lg shadow-sm border border-white/10 p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-white/80 capitalize">{type}</p>
                  <p className="text-2xl font-bold text-white">{count}</p>
                </div>
                <Icon className={`w-8 h-8 ${LOG_TYPE_COLORS[type as keyof typeof LOG_TYPE_COLORS]}`} />
              </div>
            </div>
          )
        })}
      </div>

      {/* Logs List */}
      <div className="bg-navy-dark/90 backdrop-blur-sm border border-white/10 rounded-lg shadow-sm border border-white/10 overflow-hidden">
        <div className="overflow-x-auto">
          <div className="divide-y divide-gray-200">
            {filteredLogs.map((log) => {
              const Icon = LOG_TYPE_ICONS[log.log_type as keyof typeof LOG_TYPE_ICONS] || Info
              const isExpanded = expandedLog === log.id

              return (
                <div key={log.id} className="p-4 hover:bg-white/10">
                  <div 
                    className="flex items-start justify-between cursor-pointer"
                    onClick={() => setExpandedLog(isExpanded ? null : log.id)}
                  >
                    <div className="flex items-start space-x-4 flex-1">
                      <div className={`p-2 rounded-lg ${LOG_TYPE_COLORS[log.log_type as keyof typeof LOG_TYPE_COLORS]}`}>
                        <Icon className="w-5 h-5" />
                      </div>
                      <div className="flex-1">
                        <div className="flex items-center space-x-3 mb-1">
                          <span className="font-mono text-sm text-white/70">{log.action}</span>
                          {log.duration_ms && (
                            <span className="text-xs text-white/40">{log.duration_ms}ms</span>
                          )}
                          {log.status_code && (
                            <span className={`text-xs px-2 py-0.5 rounded-full ${
                              log.status_code >= 200 && log.status_code < 300
                                ? 'bg-green-500/20 text-green-300 border border-green-500/30'
                                : 'bg-red-500/20 text-red-300 border border-red-500/30'
                            }`}>
                              {log.status_code}
                            </span>
                          )}
                        </div>
                        <p className="text-sm text-white">{log.message}</p>
                        <p className="text-xs text-white/70 mt-1">{formatDateTime(log.created_at)}</p>

                        {isExpanded && (
                          <div className="mt-3 space-y-3">
                            {log.details && Object.keys(log.details).length > 0 && (
                              <div className="p-3 bg-white/10 rounded-lg">
                                <p className="text-xs font-semibold text-white mb-2">Details:</p>
                                <pre className="text-xs text-white/80 overflow-auto max-h-96">
                                  {typeof log.details === 'string' 
                                    ? log.details 
                                    : JSON.stringify(log.details, null, 2)}
                            </pre>
                              </div>
                            )}
                            {log.analysis_id && (
                              <div className="p-3 bg-white/10 rounded-lg">
                                <p className="text-xs font-semibold text-white mb-2">Analysis ID:</p>
                                <p className="text-xs font-mono text-white/80">{log.analysis_id}</p>
                              </div>
                            )}
                            {log.duration_ms && (
                              <div className="p-3 bg-white/10 rounded-lg">
                                <p className="text-xs font-semibold text-white mb-2">Duration:</p>
                                <p className="text-xs text-white/80">{log.duration_ms}ms ({(log.duration_ms / 1000).toFixed(2)}s)</p>
                              </div>
                            )}
                            {log.action === 'excel_save_copy' && log.details?.file_path && (
                              <div className="p-3 bg-gold/20 rounded-lg border border-gold/30">
                                <p className="text-xs font-semibold text-gold mb-2">Excel File Saved:</p>
                                <a
                                  href={log.details.webUrl || '#'}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="text-xs text-gold hover:text-gold-dark flex items-center space-x-1"
                                >
                                  <ExternalLink className="w-3 h-3" />
                                  <span>{log.details.file_path}</span>
                                </a>
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        </div>

        {filteredLogs.length === 0 && (
          <div className="text-center py-12">
            <AlertCircle className="w-12 h-12 text-white/40 mx-auto mb-4" />
            <p className="text-white/70">No logs found</p>
          </div>
        )}
      </div>

      {/* SharePoint Files Modal */}
      {showFilesModal && (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-md flex items-center justify-center z-50 p-4">
          <div className="bg-navy-dark border border-gold/30 rounded-xl shadow-2xl w-full max-w-4xl max-h-[85vh] overflow-hidden flex flex-col">
            <div className="p-4 border-b border-gold/20 bg-navy-darker flex items-center justify-between">
              <h2 className="text-lg font-bold text-white">SharePoint PWN Files</h2>
              <button
                onClick={() => {
                  setShowFilesModal(false)
                  setSharePointFiles([])
                }}
                className="p-1 rounded-lg hover:bg-white/10 text-white/60 hover:text-white transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-4">
              {loadingFiles ? (
                <div className="flex items-center justify-center py-12">
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-gold"></div>
                </div>
              ) : (
                <div className="space-y-4">
                  {/* Current folder path */}
                  <div className="flex items-center space-x-2 text-sm text-white/80">
                    <span>Current folder:</span>
                    <span className="font-mono text-gold">{currentFolder}</span>
                    {currentFolder !== '/PWN' && (
                      <button
                        onClick={() => {
                          const parentPath = currentFolder.split('/').slice(0, -1).join('/') || '/PWN'
                          fetchSharePointFiles(parentPath)
                        }}
                        className="text-gold hover:text-gold-dark text-xs"
                      >
                        ← Back
                      </button>
                    )}
                  </div>

                  {/* Folders */}
                  {sharePointFolders.length > 0 && (
                    <div>
                      <h3 className="text-sm font-semibold text-white mb-2">Folders</h3>
                      <div className="space-y-2">
                        {sharePointFolders.map((folder) => (
                          <button
                            key={folder.id}
                            onClick={() => fetchSharePointFiles(folder.path)}
                            className="w-full flex items-center justify-between p-3 bg-white/5 rounded-lg hover:bg-white/10 transition-colors text-left"
                          >
                            <div className="flex items-center space-x-3 flex-1">
                              <FileSpreadsheet className="w-5 h-5 text-gold" />
                              <div className="flex-1">
                                <p className="text-white font-medium">{folder.name}</p>
                                <p className="text-xs text-white/60">
                                  Folder • {formatDateTime(folder.modified)}
                                </p>
                              </div>
                            </div>
                            <span className="text-xs text-white/60">→</span>
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Files */}
                  {sharePointFiles.length > 0 && (
                    <div>
                      <h3 className="text-sm font-semibold text-white mb-2">Files</h3>
                      <div className="space-y-2">
                        {sharePointFiles.map((file) => (
                          <div
                            key={file.id}
                            className="flex items-center justify-between p-3 bg-white/5 rounded-lg hover:bg-white/10 transition-colors"
                          >
                            <div className="flex items-center space-x-3 flex-1">
                              <FileSpreadsheet className="w-5 h-5 text-gold" />
                              <div className="flex-1">
                                <p className="text-white font-medium">{file.name}</p>
                                <p className="text-xs text-white/60">
                                  {(file.size / 1024).toFixed(2)} KB • {formatDateTime(file.modified)}
                                </p>
                              </div>
                            </div>
                            <a
                              href={file.webUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="p-2 bg-gold/20 hover:bg-gold/30 border border-gold/40 rounded-lg transition-colors"
                            >
                              <ExternalLink className="w-4 h-4 text-gold" />
                            </a>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {sharePointFiles.length === 0 && sharePointFolders.length === 0 && (
                    <div className="text-center py-12">
                      <p className="text-white/70">No files or folders found</p>
                    </div>
                  )}
                </div>
              )}
            </div>
            <div className="p-4 border-t border-gold/20 bg-navy-darker flex justify-end">
              <button
                onClick={() => {
                  setShowFilesModal(false)
                  setSharePointFiles([])
                }}
                className="px-4 py-2 bg-white/5 hover:bg-white/10 text-white rounded-lg transition-colors"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}


