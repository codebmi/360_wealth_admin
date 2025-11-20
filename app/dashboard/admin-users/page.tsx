'use client'

import { useState, useEffect } from 'react'
import { createClient } from '@/lib/supabase/client'
import { formatDateTime } from '@/lib/utils'
import { Plus, Edit, Trash2, Save, X, Shield, User, Search } from 'lucide-react'

interface AdminUser {
  id: string
  role: string
  permissions: any
  is_active: boolean
  created_at: string
  last_login: string | null
  email?: string
  full_name?: string | null
}

export default function AdminUsersPage() {
  const supabase = createClient()
  const [adminUsers, setAdminUsers] = useState<AdminUser[]>([])
  const [loading, setLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [editing, setEditing] = useState<AdminUser | null>(null)
  const [searchTerm, setSearchTerm] = useState('')
  const [formData, setFormData] = useState({
    email: '',
    password: '',
    full_name: '',
    role: 'admin',
    is_active: true,
  })

  useEffect(() => {
    fetchAdminUsers()
  }, [])

  const fetchAdminUsers = async () => {
    setLoading(true)
    try {
      // First, fetch all admin_users
      const { data: adminData, error: adminError } = await supabase
        .from('admin_users')
        .select('*')
        .order('created_at', { ascending: false })

      if (adminError) {
        console.error('Error fetching admin_users:', adminError)
        throw adminError
      }

      if (!adminData || adminData.length === 0) {
        console.log('No admin_users found in database')
        setAdminUsers([])
        return
      }

      console.log(`Found ${adminData.length} admin_users`)
      
      // Fetch profile data for each admin user
      const userIds = adminData.map(admin => admin.id).filter(Boolean)
      
      if (userIds.length === 0) {
        console.log('No user IDs to fetch profiles for')
        setAdminUsers(adminData.map(admin => ({
          ...admin,
          email: undefined,
          full_name: null
        })))
        return
      }

      const { data: profilesData, error: profilesError } = await supabase
        .from('profiles')
        .select('id, email, full_name')
        .in('id', userIds)

      if (profilesError) {
        console.warn('Error fetching profiles (non-fatal):', profilesError)
      }

      // Create a map of profile data by user ID
      const profilesMap = new Map()
      if (profilesData) {
        profilesData.forEach(profile => {
          profilesMap.set(profile.id, profile)
        })
      }

      // Enrich admin data with profile information
      const enrichedData = adminData.map(admin => {
        const profile = profilesMap.get(admin.id)
        return {
          ...admin,
          email: profile?.email || null,
          full_name: profile?.full_name || null
        }
      })

      console.log(`Enriched ${enrichedData.length} admin users with profile data`)
      setAdminUsers(enrichedData)
    } catch (error: any) {
      console.error('Error fetching admin users:', error)
      setAdminUsers([])
    } finally {
      setLoading(false)
    }
  }

  const handleCreateAdmin = async () => {
    if (!formData.email || !formData.password) {
      alert('Vul alle verplichte velden in')
      return
    }

    try {
      // Check if user already exists
      const { data: existingProfile, error: checkError } = await supabase
        .from('profiles')
        .select('id, email')
        .eq('email', formData.email.toLowerCase())
        .maybeSingle()

      if (checkError) {
        console.warn('Error checking existing user:', checkError.message)
        // Continue anyway - better to try creating than to fail completely
      } else if (existingProfile) {
        alert(`⚠️ Een account met het e-mailadres "${formData.email}" bestaat al. Gebruik een ander e-mailadres.`)
        return
      }

      // Create auth user
      const { data: authData, error: authError } = await supabase.auth.signUp({
        email: formData.email,
        password: formData.password,
        options: {
          data: {
            full_name: formData.full_name
          }
        }
      })

      if (authError) {
        // Check if error is about duplicate email
        if (authError.message.toLowerCase().includes('already') || 
            authError.message.toLowerCase().includes('exists') ||
            authError.message.toLowerCase().includes('duplicate')) {
          alert(`⚠️ Een account met het e-mailadres "${formData.email}" bestaat al. Gebruik een ander e-mailadres.`)
          return
        }
        throw authError
      }
      
      if (!authData.user) throw new Error('Failed to create user')

      // Ensure profile exists (it might be created by a trigger, but we'll create/update it explicitly)
      const { error: profileError } = await supabase
        .from('profiles')
        .upsert({
          id: authData.user.id,
          email: formData.email,
          full_name: formData.full_name || null,
          updated_at: new Date().toISOString()
        }, {
          onConflict: 'id'
        })

      if (profileError) {
        console.warn('Profile upsert warning (may already exist):', profileError.message)
        // Continue anyway - profile might be created by trigger
      }

      // Wait a bit to ensure profile is available (in case trigger is async)
      await new Promise(resolve => setTimeout(resolve, 500))

      // Create admin_users entry
      const { error: adminError } = await supabase
        .from('admin_users')
        .insert([{
          id: authData.user.id,
          role: formData.role,
          is_active: formData.is_active,
          created_by: (await supabase.auth.getUser()).data.user?.id
        }])

      if (adminError) throw adminError

      alert('✅ Admin gebruiker succesvol aangemaakt!')
      setShowForm(false)
      setFormData({
        email: '',
        password: '',
        full_name: '',
        role: 'admin',
        is_active: true,
      })
      fetchAdminUsers()
    } catch (error: any) {
      console.error('Error creating admin user:', error)
      alert(`❌ Fout bij aanmaken admin gebruiker: ${error.message}`)
    }
  }

  const handleUpdateAdmin = async () => {
    if (!editing) return

    try {
      const { error } = await supabase
        .from('admin_users')
        .update({
          role: formData.role,
          is_active: formData.is_active,
        })
        .eq('id', editing.id)

      if (error) throw error

      alert('Admin user updated successfully')
      setShowForm(false)
      setEditing(null)
      fetchAdminUsers()
    } catch (error: any) {
      alert(`Error updating admin user: ${error.message}`)
    }
  }

  const handleEdit = (admin: AdminUser) => {
    setEditing(admin)
    setFormData({
      email: admin.email || '',
      password: '',
      full_name: admin.full_name || '',
      role: admin.role,
      is_active: admin.is_active,
    })
    setShowForm(true)
  }

  const handleToggleActive = async (adminId: string, currentStatus: boolean) => {
    try {
      const { error } = await supabase
        .from('admin_users')
        .update({ is_active: !currentStatus })
        .eq('id', adminId)

      if (error) throw error

      alert(`Admin ${!currentStatus ? 'activated' : 'deactivated'} successfully`)
      fetchAdminUsers()
    } catch (error: any) {
      alert(`Error updating admin status: ${error.message}`)
    }
  }

  const filteredAdmins = adminUsers.filter(admin =>
    admin.email?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    admin.full_name?.toLowerCase().includes(searchTerm.toLowerCase())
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
          <h1 className="text-3xl font-bold text-white">Admin Users</h1>
          <p className="text-white/80 mt-1">Manage admin users and permissions</p>
        </div>
        <button
          onClick={() => {
            setEditing(null)
            setFormData({
              email: '',
              password: '',
              full_name: '',
              role: 'admin',
              is_active: true,
            })
            setShowForm(true)
          }}
          className="flex items-center px-4 py-2 bg-gold text-navy rounded-lg hover:bg-gold-dark transition-colors font-semibold"
        >
          <Plus className="w-5 h-5 mr-2" />
          Add Admin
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

      {/* Admin Users Table */}
      <div className="bg-navy-dark border border-gold/20 rounded-lg shadow-sm border border-white/10 overflow-hidden">
        <table className="w-full">
          <thead className="bg-white/5 border-b border-white/10">
            <tr>
              <th className="px-6 py-4 text-left text-xs font-semibold text-gray-700 uppercase">User</th>
              <th className="px-6 py-4 text-left text-xs font-semibold text-gray-700 uppercase">Role</th>
              <th className="px-6 py-4 text-left text-xs font-semibold text-gray-700 uppercase">Last Login</th>
              <th className="px-6 py-4 text-left text-xs font-semibold text-gray-700 uppercase">Status</th>
              <th className="px-6 py-4 text-right text-xs font-semibold text-gray-700 uppercase">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-200">
            {filteredAdmins.map((admin) => (
              <tr key={admin.id} className="hover:bg-white/10">
                <td className="px-6 py-4">
                  <div className="flex items-center">
                    <div className="w-10 h-10 rounded-full bg-navy text-white flex items-center justify-center font-semibold">
                      {admin.email?.charAt(0).toUpperCase()}
                    </div>
                    <div className="ml-4">
                      <p className="font-medium text-white">{admin.full_name || 'No name'}</p>
                      <p className="text-sm text-white/80">{admin.email}</p>
                    </div>
                  </div>
                </td>
                <td className="px-6 py-4">
                  <span className={`px-3 py-1 rounded-full text-xs font-medium ${
                    admin.role === 'super_admin'
                      ? 'bg-purple-500/20 text-purple-300 border border-purple-500/30'
                      : 'bg-blue-500/20 text-blue-300 border border-blue-500/30'
                  }`}>
                    {admin.role === 'super_admin' ? (
                      <><Shield className="w-3 h-3 inline mr-1" />Super Admin</>
                    ) : (
                      <><User className="w-3 h-3 inline mr-1" />Admin</>
                    )}
                  </span>
                </td>
                <td className="px-6 py-4 text-sm text-white/80">
                  {admin.last_login ? formatDateTime(admin.last_login) : 'Never'}
                </td>
                <td className="px-6 py-4">
                  <button
                    onClick={() => handleToggleActive(admin.id, admin.is_active)}
                    className={`px-3 py-1 rounded-full text-xs font-medium cursor-pointer transition-colors ${
                      admin.is_active
                        ? 'bg-green-500/20 text-green-300 border border-green-500/30 hover:bg-green-200'
                        : 'bg-white/10 text-gray-700 hover:bg-gray-200'
                    }`}
                  >
                    {admin.is_active ? 'Active' : 'Inactive'}
                  </button>
                </td>
                <td className="px-6 py-4 text-right">
                  <button
                    onClick={() => handleEdit(admin)}
                    className="inline-flex items-center px-3 py-1.5 bg-navy text-white rounded-lg hover:bg-navy-dark transition-colors text-sm"
                  >
                    <Edit className="w-4 h-4 mr-1" />
                    Edit
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {filteredAdmins.length === 0 && (
          <div className="text-center py-12">
            <User className="w-12 h-12 text-white/40 mx-auto mb-4" />
            <p className="text-white/70">No admin users found</p>
          </div>
        )}
      </div>

      {/* Form Modal */}
      {showForm && (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-md z-50 flex items-center justify-center p-4">
          <div className="bg-navy-dark border border-gold/20 rounded-xl shadow-2xl max-w-md w-full">
            <div className="bg-gradient-to-r from-gold/20 to-gold/10 border-b border-gold/30 px-6 py-4 flex items-center justify-between">
              <h3 className="text-xl font-bold text-gold">
                {editing ? 'Edit Admin User' : 'Create Admin User'}
              </h3>
              <button onClick={() => setShowForm(false)} className="text-gold/60 hover:text-gold">
                <X className="w-6 h-6" />
              </button>
            </div>

            <div className="p-6 space-y-4">
              {!editing && (
                <>
                  <div>
                    <label className="block text-sm font-semibold text-white mb-2">Email *</label>
                    <input
                      type="email"
                      value={formData.email}
                      onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                      placeholder="admin@aureus.com"
                      className="w-full px-3 py-2 bg-navy/50 border border-white/30 text-white placeholder-white/40 border-white/30 bg-navy/50 rounded-lg focus:ring-2 focus:ring-navy"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-semibold text-white mb-2">Password *</label>
                    <input
                      type="password"
                      value={formData.password}
                      onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                      placeholder="Strong password"
                      className="w-full px-3 py-2 bg-navy/50 border border-white/30 text-white placeholder-white/40 border-white/30 bg-navy/50 rounded-lg focus:ring-2 focus:ring-navy"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-semibold text-white mb-2">Full Name</label>
                    <input
                      type="text"
                      value={formData.full_name}
                      onChange={(e) => setFormData({ ...formData, full_name: e.target.value })}
                      placeholder="John Doe"
                      className="w-full px-3 py-2 bg-navy/50 border border-white/30 text-white placeholder-white/40 border-white/30 bg-navy/50 rounded-lg focus:ring-2 focus:ring-navy"
                    />
                  </div>
                </>
              )}

              <div>
                <label className="block text-sm font-semibold text-white mb-2">Role</label>
                <select
                  value={formData.role}
                  onChange={(e) => setFormData({ ...formData, role: e.target.value })}
                  className="w-full px-3 py-2 bg-navy/50 border border-white/30 text-white placeholder-white/40 border-white/30 bg-navy/50 rounded-lg focus:ring-2 focus:ring-navy"
                >
                  <option value="admin">Admin</option>
                  <option value="super_admin">Super Admin</option>
                </select>
              </div>

              <label className="flex items-center space-x-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={formData.is_active}
                  onChange={(e) => setFormData({ ...formData, is_active: e.target.checked })}
                  className="w-5 h-5 text-green-600 border-white/20 rounded focus:ring-green-600"
                />
                <span className="text-sm font-medium text-white">Active</span>
              </label>
            </div>

            <div className="bg-white/5 border-t border-white/10 px-6 py-4 flex items-center justify-end space-x-3">
              <button
                onClick={() => setShowForm(false)}
                className="px-4 py-2 text-gray-700 hover:bg-gray-200 rounded-lg transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={editing ? handleUpdateAdmin : handleCreateAdmin}
                className="px-6 py-2 bg-navy text-white rounded-lg hover:bg-navy-dark transition-colors font-semibold flex items-center"
              >
                <Save className="w-4 h-4 mr-2" />
                {editing ? 'Update' : 'Create'} Admin
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}


