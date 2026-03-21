import Link from 'next/link'
import { 
  LayoutDashboard, 
  Users, 
  Star,
  Building2,
  MessageSquareWarning, 
  Flag,
  CreditCard,
  ShieldAlert,
  BrainCircuit,
  Settings,
  LogOut
} from 'lucide-react'
import { createClient } from '@/utils/supabase/server'
import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'

const navItems = [
  { name: 'Dashboard', href: '/dashboard', icon: LayoutDashboard },
  { name: 'Users', href: '/users', icon: Users },
  { name: 'Influencers', href: '/influencers', icon: Star },
  { name: 'Brands', href: '/brands', icon: Building2 },
  { name: 'Campaigns', href: '/campaigns', icon: Flag },
  { name: 'Disputes', href: '/disputes', icon: MessageSquareWarning },
  { name: 'Payments', href: '/payments', icon: CreditCard },
  { name: 'Reports', href: '/reports', icon: ShieldAlert },
  { name: 'AI Insights', href: '/ai-insights', icon: BrainCircuit },
]

export default function Sidebar() {
  return (
    <div className="flex h-screen w-64 flex-col border-r border-zinc-800 bg-zinc-950">
      <div className="flex h-16 shrink-0 items-center px-6">
        <span className="text-lg font-bold tracking-tight text-white flex items-center gap-2">
          <div className="w-8 h-8 bg-indigo-600 rounded-md flex items-center justify-center font-bold text-white">
            CH
          </div>
          Admin Portal
        </span>
      </div>
      
      <div className="flex flex-1 flex-col overflow-y-auto pt-4">
        <nav className="flex-1 space-y-1 px-3">
          {navItems.map((item) => {
            const Icon = item.icon
            return (
              <Link
                key={item.name}
                href={item.href}
                className="group flex items-center rounded-md px-3 py-2 text-sm font-medium text-zinc-300 hover:bg-zinc-800 hover:text-white"
              >
                <Icon
                  className="mr-3 h-5 w-5 flex-shrink-0 text-zinc-400 group-hover:text-white"
                  aria-hidden="true"
                />
                {item.name}
              </Link>
            )
          })}
        </nav>
      </div>

      <div className="shrink-0 p-4 border-t border-zinc-800">
        <Link
          href="/settings"
          className="group flex items-center rounded-md px-3 py-2 text-sm font-medium text-zinc-300 hover:bg-zinc-800 hover:text-white mb-2"
        >
          <Settings className="mr-3 h-5 w-5 text-zinc-400 group-hover:text-white" />
          Settings
        </Link>
        <form action={async () => {
          'use server'
          const supabase = createClient(cookies())
          await supabase.auth.signOut()
          redirect('/login')
        }}>
          <button className="w-full group flex items-center rounded-md px-3 py-2 text-sm font-medium text-zinc-300 hover:bg-zinc-800 hover:text-white">
            <LogOut className="mr-3 h-5 w-5 text-zinc-400 group-hover:text-white" />
            Sign Out
          </button>
        </form>
      </div>
    </div>
  )
}
