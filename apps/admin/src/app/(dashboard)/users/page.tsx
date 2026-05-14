'use client'

import { createClient } from '@/lib/supabase/client'
import { useEffect, useState } from 'react'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { Shield, Star, Briefcase, Search, Ban, CheckCircle, Trash2, UserCog } from "lucide-react"

interface UserProfile {
  id: string;
  name: string;
  email: string;
  role: string;
  status: string;
  joined: string;
  country: string;
}

export default function UsersPage() {
  const [allUsers, setAllUsers] = useState<UserProfile[]>([])
  const [, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [filterRole, setFilterRole] = useState<string>('all')
  const [filterStatus, setFilterStatus] = useState<string>('all')

  useEffect(() => {
    const fetchUsers = async () => {
      const supabase = createClient()
      const { data, error } = await supabase
        .from('users')
        .select(`
          id,
          email,
          role,
          created_at,
          influencers(first_name, last_name, status, location),
          brands(company_name, status, location)
        `)
      
      if (data && !error) {
        type UserRow = {
          id: string;
          email: string;
          role: string;
          created_at: string;
          influencers?: { first_name?: string; last_name?: string; status?: string; location?: string } | Array<{ first_name?: string; last_name?: string; status?: string; location?: string }>;
          brands?: { company_name?: string; status?: string; location?: string } | Array<{ company_name?: string; status?: string; location?: string }>;
        };
        const mappedUsers = (data as UserRow[]).map((u) => {
          let name = 'Unknown'
          let status = 'active'
          let country = 'Unknown'
          
          const inf = Array.isArray(u.influencers) ? u.influencers[0] : u.influencers;
          const brd = Array.isArray(u.brands) ? u.brands[0] : u.brands;
          
          if (u.role === 'influencer' && inf) {
            name = `${inf.first_name || ''} ${inf.last_name || ''}`.trim() || 'Unknown'
            status = inf.status || 'active'
            country = inf.location || 'Unknown'
          } else if (u.role === 'brand' && brd) {
            name = brd.company_name || 'Unknown'
            status = brd.status || 'active'
            country = brd.location || 'Unknown'
          } else if (u.role === 'admin') {
            name = 'Admin User'
            country = 'System'
          }

          return {
            id: u.id,
            name,
            email: u.email,
            role: u.role,
            status,
            country,
            joined: u.created_at ? new Date(u.created_at).toISOString().split('T')[0] : 'Unknown'
          }
        })
        setAllUsers(mappedUsers)
      }
      setLoading(false)
    }
    
    fetchUsers()
  }, [])

  const filteredUsers = allUsers.filter((user) => {
    const matchesSearch = !search || 
      user.name.toLowerCase().includes(search.toLowerCase()) || 
      user.email.toLowerCase().includes(search.toLowerCase())
    const matchesRole = filterRole === 'all' || user.role === filterRole
    const matchesStatus = filterStatus === 'all' || user.status === filterStatus
    return matchesSearch && matchesRole && matchesStatus
  })

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-white mb-2">Users Directory</h1>
          <p className="text-zinc-400">Manage all registered accounts across the platform.</p>
        </div>
      </div>

      {/* Search + Filters */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[200px] max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-500" />
          <Input
            placeholder="Search by name or email..."
            className="pl-10 bg-zinc-900 border-zinc-700 text-zinc-100"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <select
          className="h-10 rounded-md border border-zinc-700 bg-zinc-900 px-3 text-sm text-zinc-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
          value={filterRole}
          onChange={(e) => setFilterRole(e.target.value)}
        >
          <option value="all">All roles</option>
          <option value="influencer">Influencer</option>
          <option value="brand">Brand</option>
          <option value="admin">Admin</option>
        </select>
        <select
          className="h-10 rounded-md border border-zinc-700 bg-zinc-900 px-3 text-sm text-zinc-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
          value={filterStatus}
          onChange={(e) => setFilterStatus(e.target.value)}
        >
          <option value="all">All statuses</option>
          <option value="active">Active</option>
          <option value="verified">Verified</option>
          <option value="suspended">Suspended</option>
        </select>
      </div>

      <Card className="bg-zinc-900 border-zinc-800">
        <CardHeader>
          <CardTitle className="text-zinc-100">All Users ({filteredUsers.length})</CardTitle>
          <CardDescription className="text-zinc-400">
            A list of all users including admins, brands, and influencers.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow className="border-zinc-800 hover:bg-zinc-800/50">
                <TableHead className="text-zinc-400">Name</TableHead>
                <TableHead className="text-zinc-400">Email</TableHead>
                <TableHead className="text-zinc-400">Role</TableHead>
                <TableHead className="text-zinc-400">Status</TableHead>
                <TableHead className="text-zinc-400">Country</TableHead>
                <TableHead className="text-zinc-400">Signed Up</TableHead>
                <TableHead className="text-zinc-400 text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredUsers.map((user) => (
                <TableRow key={user.id} className="border-zinc-800 hover:bg-zinc-800/50">
                  <TableCell className="font-medium text-zinc-100">
                    <div className="flex items-center gap-2">
                       {user.role === 'admin' && <Shield className="w-4 h-4 text-indigo-500"/>}
                       {user.role === 'brand' && <Briefcase className="w-4 h-4 text-emerald-500"/>}
                       {user.role === 'influencer' && <Star className="w-4 h-4 text-amber-500"/>}
                       {user.name}
                    </div>
                  </TableCell>
                  <TableCell className="text-zinc-300">{user.email}</TableCell>
                  <TableCell>
                    <Badge variant="outline" className="capitalize border-zinc-700 text-zinc-300">
                      {user.role}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <Badge 
                      variant="secondary"
                      className={`capitalize ${
                        user.status === 'active' ? 'bg-emerald-500/10 text-emerald-500' :
                        user.status === 'verified' ? 'bg-blue-500/10 text-blue-500' :
                        user.status === 'suspended' ? 'bg-red-500/10 text-red-500' :
                        'bg-zinc-800 text-zinc-400'
                      }`}
                    >
                      {user.status}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-zinc-400">{user.country}</TableCell>
                  <TableCell className="text-zinc-400">{user.joined}</TableCell>
                  <TableCell className="text-right">
                    <div className="flex items-center justify-end gap-1">
                      <Button variant="ghost" size="icon" className="text-zinc-400 hover:text-white hover:bg-zinc-800" title="View Profile">
                        <UserCog className="h-4 w-4" />
                      </Button>
                      {user.status !== 'verified' && (
                        <Button variant="ghost" size="icon" className="text-zinc-400 hover:text-emerald-500 hover:bg-zinc-800" title="Verify">
                          <CheckCircle className="h-4 w-4" />
                        </Button>
                      )}
                      {user.status !== 'suspended' && user.role !== 'admin' && (
                        <Button variant="ghost" size="icon" className="text-zinc-400 hover:text-amber-500 hover:bg-zinc-800" title="Suspend">
                          <Ban className="h-4 w-4" />
                        </Button>
                      )}
                      {user.role !== 'admin' && (
                        <Button variant="ghost" size="icon" className="text-zinc-400 hover:text-red-500 hover:bg-zinc-800" title="Delete">
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      )}
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  )
}
