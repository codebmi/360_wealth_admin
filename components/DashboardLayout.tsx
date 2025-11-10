'use client'

import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import Image from 'next/image'
import { createClient } from '@/lib/supabase/client'
import { 
  LayoutDashboard, 
  Users, 
  MessageSquare, 
  FileSpreadsheet,
  ListChecks,
  ScrollText,
  BarChart3,
  UserCog,
  LogOut,
  ChevronDown,
  PanelLeftClose,
  PanelLeftOpen,
  X,
  Bell,
  User
} from 'lucide-react'
import { useState, useEffect } from 'react'

interface DashboardLayoutProps {
  children: React.ReactNode
}

const menuItems = [
  {
    title: 'Dashboard',
    href: '/dashboard',
    icon: LayoutDashboard,
  },
  {
    title: 'Clients',
    href: '/dashboard/clients',
    icon: Users,
  },
  {
    title: 'Questions Builder',
    href: '/dashboard/questions',
    icon: MessageSquare,
  },
  {
    title: 'PWN',
    icon: FileSpreadsheet,
    submenu: [
      {
        title: 'PWN Mapping',
        href: '/dashboard/pwn/mapping',
      },
      {
        title: 'PWN Logs',
        href: '/dashboard/pwn/logs',
      },
    ],
  },
  {
    title: 'Flows',
    href: '/dashboard/flows',
    icon: ListChecks,
  },
  {
    title: 'Analytics',
    href: '/dashboard/analytics',
    icon: BarChart3,
  },
  {
    title: 'Admin Users',
    href: '/dashboard/admin-users',
    icon: UserCog,
  },
]

export default function DashboardLayout({ children }: DashboardLayoutProps) {
  const pathname = usePathname()
  const router = useRouter()
  const supabase = createClient()
  const [user, setUser] = useState<any>(null)
  const [expandedMenu, setExpandedMenu] = useState<string | null>('PWN')
  const [sidebarOpen, setSidebarOpen] = useState(true)
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)

  useEffect(() => {
    const getUser = async () => {
      const { data: { user } } = await supabase.auth.getUser()
      setUser(user)
    }
    getUser()
  }, [])

  const handleLogout = async () => {
    await supabase.auth.signOut()
    router.push('/login')
    router.refresh()
  }

  const isActive = (href: string) => {
    if (href === '/dashboard') {
      return pathname === '/dashboard'
    }
    return pathname === href || pathname.startsWith(href + '/')
  }

  const toggleSubmenu = (title: string) => {
    setExpandedMenu(expandedMenu === title ? null : title)
  }

  return (
    <div className="min-h-screen bg-navy-darker">
      {/* Sidebar */}
      <aside 
        className={`fixed top-0 left-0 z-40 h-screen transition-all duration-300 ${
          mobileMenuOpen ? 'translate-x-0' : '-translate-x-full'
        } lg:translate-x-0 ${sidebarOpen ? 'w-64' : 'w-20'}`}
      >
        <div className="h-full flex flex-col bg-navy-dark border-r border-gold/20 shadow-2xl">
          {/* Logo */}
          <div className="flex items-center justify-between p-5 border-b border-gold/20 bg-navy-darker">
            {sidebarOpen && (
              <div className="flex items-center space-x-3 flex-1">
                <div className="relative">
                  <div className="absolute inset-0 bg-gold/30 rounded-full blur-xl"></div>
                  <Image 
                    src="/images/logo_icon.png" 
                    alt="Aureus" 
                    width={40} 
                    height={40}
                    className="relative drop-shadow-2xl"
                  />
                </div>
                <div className="flex-1">
                  <h2 className="text-white font-bold text-lg tracking-tight">Aureus 360</h2>
                  <p className="text-gold text-xs font-semibold">Admin Panel</p>
                </div>
              </div>
            )}
            {!sidebarOpen && (
              <div className="relative mx-auto">
                <div className="absolute inset-0 bg-gold/30 rounded-full blur-xl"></div>
                <Image 
                  src="/images/logo_icon.png" 
                  alt="Aureus" 
                  width={40} 
                  height={40}
                  className="relative"
                />
              </div>
            )}
            <div className="flex items-center space-x-2">
              <button
                onClick={() => setSidebarOpen(!sidebarOpen)}
                className="hidden lg:flex items-center justify-center w-8 h-8 rounded-lg bg-white/5 hover:bg-white/10 text-white transition-all border border-white/10 hover:border-gold/30"
                title={sidebarOpen ? 'Collapse sidebar' : 'Expand sidebar'}
              >
                {sidebarOpen ? (
                  <PanelLeftClose className="w-4 h-4" />
                ) : (
                  <PanelLeftOpen className="w-4 h-4" />
                )}
              </button>
            <button
              onClick={() => setMobileMenuOpen(false)}
              className="lg:hidden text-white hover:text-gold transition-colors"
            >
              <X className="w-6 h-6" />
            </button>
            </div>
          </div>

          {/* Navigation */}
          <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
            {menuItems.map((item) => (
              <div key={item.title}>
                {item.submenu ? (
                  <>
                    <button
                      onClick={() => toggleSubmenu(item.title)}
                      className={`w-full flex items-center justify-between px-4 py-3 text-sm font-medium rounded-lg transition-all ${
                        sidebarOpen ? '' : 'justify-center'
                      } ${
                        expandedMenu === item.title
                          ? 'bg-gold/20 text-gold shadow-lg shadow-gold/10'
                          : 'text-white/80 hover:bg-white/5 hover:text-white'
                      }`}
                    >
                      <div className="flex items-center space-x-3">
                        <item.icon className={`${sidebarOpen ? 'w-5 h-5' : 'w-6 h-6'}`} />
                        {sidebarOpen && <span>{item.title}</span>}
                      </div>
                      {sidebarOpen && (
                        <ChevronDown 
                          className={`w-4 h-4 transition-transform ${
                            expandedMenu === item.title ? 'rotate-180' : ''
                          }`} 
                        />
                      )}
                    </button>
                    {expandedMenu === item.title && sidebarOpen && (
                      <div className="mt-1 ml-4 space-y-1 pl-4 border-l-2 border-gold/30">
                        {item.submenu.map((subitem) => (
                          <Link
                            key={subitem.href}
                            href={subitem.href}
                            className={`block px-4 py-2 text-sm rounded-lg transition-all ${
                              isActive(subitem.href)
                                ? 'bg-gradient-to-r from-gold to-gold-light text-navy-darker font-bold shadow-lg shadow-gold/20'
                                : 'text-white/70 hover:text-white hover:bg-white/5'
                            }`}
                          >
                            {subitem.title}
                          </Link>
                        ))}
                      </div>
                    )}
                  </>
                ) : (
                  <Link
                    href={item.href!}
                    className={`flex items-center space-x-3 px-4 py-3 text-sm font-medium rounded-lg transition-all ${
                      sidebarOpen ? '' : 'justify-center'
                    } ${
                      isActive(item.href!)
                        ? 'bg-gradient-to-r from-gold to-gold-light text-navy-darker font-bold shadow-lg shadow-gold/20'
                        : 'text-white/80 hover:bg-white/5 hover:text-white'
                    }`}
                  >
                    <item.icon className={`${sidebarOpen ? 'w-5 h-5' : 'w-6 h-6'}`} />
                    {sidebarOpen && <span>{item.title}</span>}
                  </Link>
                )}
              </div>
            ))}
          </nav>

          {/* User Section */}
          <div className="p-4 border-t border-gold/20 bg-navy-darker">
            {sidebarOpen ? (
              <div className="space-y-3">
                <div className="flex items-center space-x-3 p-3 rounded-lg bg-white/5 border border-white/10">
                  <div className="w-10 h-10 rounded-full bg-gradient-to-br from-gold to-gold-dark flex items-center justify-center shadow-lg">
                    <User className="w-5 h-5 text-navy-darker" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold text-white truncate">
                      {user?.user_metadata?.full_name || user?.email?.split('@')[0] || 'Admin'}
                    </p>
                    <p className="text-xs text-gold font-medium">Super Admin</p>
                  </div>
                </div>
                <button
                  onClick={handleLogout}
                  className="w-full flex items-center justify-center space-x-2 px-4 py-2.5 bg-red-600 hover:bg-red-700 text-white rounded-lg transition-all shadow-lg hover:shadow-xl font-medium"
                >
                  <LogOut className="w-4 h-4" />
                  <span>Logout</span>
                </button>
              </div>
            ) : (
              <button
                onClick={handleLogout}
                className="w-full flex items-center justify-center p-3 bg-red-600 hover:bg-red-700 text-white rounded-lg transition-all shadow-lg"
              >
                <LogOut className="w-5 h-5" />
              </button>
            )}
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <div className={`transition-all duration-300 ${sidebarOpen ? 'lg:ml-64' : 'lg:ml-20'}`}>
        {/* Mobile menu button - moved to top of content */}
        <div className="lg:hidden p-4 border-b border-gold/20 bg-navy-dark">
                <button
                  onClick={() => setMobileMenuOpen(true)}
            className="p-2 rounded-lg bg-white/5 text-white"
                >
                  <FileSpreadsheet className="w-6 h-6" />
                </button>
              </div>

        {/* Page Content */}
        <main className="p-6">
          {children}
        </main>
      </div>

      {/* Mobile menu backdrop */}
      {mobileMenuOpen && (
        <div 
          className="fixed inset-0 bg-black/60 backdrop-blur-sm z-30 lg:hidden"
          onClick={() => setMobileMenuOpen(false)}
        />
      )}
    </div>
  )
}
