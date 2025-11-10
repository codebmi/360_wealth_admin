import { BarChart3, TrendingUp, Users, Activity } from 'lucide-react'

export default function AnalyticsPage() {
  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold text-white">Analytics</h1>
        <p className="text-white/80 mt-1">View insights and statistics (Coming Soon)</p>
      </div>

      {/* Mock Stats */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {[
          { title: 'Total Analyses', value: '245', icon: BarChart3, color: 'bg-blue-500' },
          { title: 'Completion Rate', value: '87%', icon: TrendingUp, color: 'bg-green-500' },
          { title: 'Active Users', value: '124', icon: Users, color: 'bg-purple-500' },
          { title: 'Questions Answered', value: '3.2K', icon: Activity, color: 'bg-orange-500' },
        ].map((stat) => (
          <div key={stat.title} className="bg-navy-dark/90 backdrop-blur-sm border border-white/10 rounded-xl shadow-sm border border-white/10 p-6">
            <div className="flex items-center justify-between mb-4">
              <div className={`${stat.color} p-3 rounded-lg`}>
                <stat.icon className="w-6 h-6 text-white" />
              </div>
            </div>
            <h3 className="text-white/80 text-sm font-medium mb-1">{stat.title}</h3>
            <p className="text-3xl font-bold text-white">{stat.value}</p>
          </div>
        ))}
      </div>

      {/* Mock Charts Placeholder */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-navy-dark/90 backdrop-blur-sm border border-white/10 rounded-xl shadow-sm border border-white/10 p-6">
          <h2 className="text-xl font-bold text-white mb-4">Analyses Over Time</h2>
          <div className="h-64 flex items-center justify-center border-2 border-dashed border-white/20 rounded-lg">
            <div className="text-center">
              <BarChart3 className="w-12 h-12 text-white/40 mx-auto mb-2" />
              <p className="text-white/70">Chart Coming Soon</p>
            </div>
          </div>
        </div>

        <div className="bg-navy-dark/90 backdrop-blur-sm border border-white/10 rounded-xl shadow-sm border border-white/10 p-6">
          <h2 className="text-xl font-bold text-white mb-4">Category Distribution</h2>
          <div className="h-64 flex items-center justify-center border-2 border-dashed border-white/20 rounded-lg">
            <div className="text-center">
              <Activity className="w-12 h-12 text-white/40 mx-auto mb-2" />
              <p className="text-white/70">Chart Coming Soon</p>
            </div>
          </div>
        </div>
      </div>

      {/* Feature List */}
      <div className="bg-gradient-to-r from-navy to-navy-dark rounded-xl shadow-lg p-8 text-white">
        <h2 className="text-2xl font-bold mb-4">📊 Upcoming Analytics Features</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-2">
            <div className="flex items-center space-x-2">
              <div className="w-2 h-2 bg-gold rounded-full"></div>
              <span>User behavior analysis</span>
            </div>
            <div className="flex items-center space-x-2">
              <div className="w-2 h-2 bg-gold rounded-full"></div>
              <span>Question completion rates</span>
            </div>
            <div className="flex items-center space-x-2">
              <div className="w-2 h-2 bg-gold rounded-full"></div>
              <span>Average analysis duration</span>
            </div>
          </div>
          <div className="space-y-2">
            <div className="flex items-center space-x-2">
              <div className="w-2 h-2 bg-gold rounded-full"></div>
              <span>Category popularity trends</span>
            </div>
            <div className="flex items-center space-x-2">
              <div className="w-2 h-2 bg-gold rounded-full"></div>
              <span>PWN integration success rate</span>
            </div>
            <div className="flex items-center space-x-2">
              <div className="w-2 h-2 bg-gold rounded-full"></div>
              <span>Export reports (PDF/Excel)</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}


