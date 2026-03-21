'use client'

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Activity, DollarSign, Users, Briefcase, AlertTriangle, TrendingUp, ArrowUpRight, ArrowDownRight } from 'lucide-react'
import { useState, useEffect } from 'react'

// Simple bar chart component to avoid the placeholder stub
function MiniBarChart({ data }: { data: { label: string; value: number; color: string }[] }) {
  const max = Math.max(...data.map(d => d.value))
  return (
    <div className="flex items-end gap-2 h-[180px]">
      {data.map((d, i) => (
        <div key={i} className="flex-1 flex flex-col items-center gap-1">
          <div className="w-full rounded-t-sm relative group" style={{ height: `${(d.value / max) * 100}%`, backgroundColor: d.color }}>
            <div className="absolute -top-6 left-1/2 -translate-x-1/2 opacity-0 group-hover:opacity-100 transition-opacity bg-zinc-800 text-white text-xs px-2 py-1 rounded whitespace-nowrap">
              {d.value}
            </div>
          </div>
          <span className="text-[10px] text-zinc-500">{d.label}</span>
        </div>
      ))}
    </div>
  )
}

const weeklyData = [
  { label: 'Mon', value: 32, color: '#6366f1' },
  { label: 'Tue', value: 45, color: '#6366f1' },
  { label: 'Wed', value: 28, color: '#6366f1' },
  { label: 'Thu', value: 64, color: '#6366f1' },
  { label: 'Fri', value: 52, color: '#6366f1' },
  { label: 'Sat', value: 18, color: '#4f46e5' },
  { label: 'Sun', value: 12, color: '#4f46e5' },
]

const recentAlerts = [
  { type: 'payment_failed', message: 'Brand charge failed for campaign #1042', time: '12 min ago' },
  { type: 'dispute_opened', message: 'New dispute: DSP-1031 (TechGeek vs AudioPro)', time: '34 min ago' },
  { type: 'account_flagged', message: 'Account SuspiciousBrandCo flagged by 3 users', time: '1 hr ago' },
  { type: 'payment_failed', message: 'Payout to @fitgurulife failed — invalid bank', time: '2 hrs ago' },
  { type: 'campaign_flagged', message: 'Campaign "Weight Loss Miracle" auto-flagged', time: '3 hrs ago' },
]

export default function DashboardPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight text-white mb-2">Dashboard</h1>
        <p className="text-zinc-400">Overview of platform metrics and recent activity.</p>
      </div>

      {/* KPI Cards */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-5">
        <Card className="bg-zinc-900 border-zinc-800 text-zinc-100">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Revenue (30d)</CardTitle>
            <DollarSign className="h-4 w-4 text-zinc-400" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">$45,231</div>
            <p className="text-xs text-emerald-500 flex items-center gap-1 mt-1"><ArrowUpRight className="w-3 h-3" /> +20.1% from last month</p>
          </CardContent>
        </Card>

        <Card className="bg-zinc-900 border-zinc-800 text-zinc-100">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">New Signups (30d)</CardTitle>
            <Users className="h-4 w-4 text-zinc-400" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">+2,350</div>
            <p className="text-xs text-emerald-500 flex items-center gap-1 mt-1"><ArrowUpRight className="w-3 h-3" /> +180 today</p>
          </CardContent>
        </Card>

        <Card className="bg-zinc-900 border-zinc-800 text-zinc-100">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Active Campaigns</CardTitle>
            <Briefcase className="h-4 w-4 text-zinc-400" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">142</div>
            <p className="text-xs text-zinc-400 mt-1">12 ending this week</p>
          </CardContent>
        </Card>

        <Card className="bg-zinc-900 border-zinc-800 text-zinc-100">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Open Disputes</CardTitle>
            <AlertTriangle className="h-4 w-4 text-amber-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-amber-500">4</div>
            <p className="text-xs text-zinc-400 mt-1">2 escalated</p>
          </CardContent>
        </Card>

        <Card className="bg-zinc-900 border-zinc-800 text-zinc-100">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-red-500">Failed Payouts</CardTitle>
            <AlertTriangle className="h-4 w-4 text-red-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-red-500">3</div>
            <p className="text-xs text-zinc-400 mt-1">Requires manual action</p>
          </CardContent>
        </Card>
      </div>

      {/* Charts + Alerts Row */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-7">
        <Card className="col-span-4 bg-zinc-900 border-zinc-800 text-zinc-100">
          <CardHeader>
            <CardTitle>Campaign Activity (This Week)</CardTitle>
          </CardHeader>
          <CardContent>
            <MiniBarChart data={weeklyData} />
          </CardContent>
        </Card>

        <Card className="col-span-3 bg-zinc-900 border-zinc-800 text-zinc-100">
          <CardHeader>
            <CardTitle>Recent Alerts</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {recentAlerts.map((alert, i) => (
                <div key={i} className="flex items-start gap-3">
                  <div className={`mt-0.5 w-7 h-7 rounded-full flex items-center justify-center shrink-0 ${
                    alert.type === 'payment_failed' ? 'bg-red-500/20' :
                    alert.type === 'dispute_opened' ? 'bg-amber-500/20' :
                    'bg-orange-500/20'
                  }`}>
                    <AlertTriangle className={`w-3.5 h-3.5 ${
                      alert.type === 'payment_failed' ? 'text-red-500' :
                      alert.type === 'dispute_opened' ? 'text-amber-500' :
                      'text-orange-500'
                    }`} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm text-zinc-200 truncate">{alert.message}</p>
                    <p className="text-xs text-zinc-500 mt-0.5">{alert.time}</p>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
