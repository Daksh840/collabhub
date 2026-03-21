import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { BrainCircuit, BarChart3, DollarSign, Zap } from "lucide-react"

export default function AIInsightsPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight text-white mb-2">AI System Monitoring</h1>
        <p className="text-zinc-400">Match score distribution, API costs, and cache performance.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card className="bg-zinc-900 border-zinc-800">
          <CardHeader className="pb-2"><CardTitle className="text-sm text-zinc-400 flex items-center gap-1"><BrainCircuit className="w-4 h-4" /> Avg Match Score</CardTitle></CardHeader>
          <CardContent><div className="text-3xl font-bold text-indigo-400">82.4%</div><p className="text-xs text-zinc-500 mt-1">Across all campaigns</p></CardContent>
        </Card>
        <Card className="bg-zinc-900 border-zinc-800">
          <CardHeader className="pb-2"><CardTitle className="text-sm text-zinc-400 flex items-center gap-1"><DollarSign className="w-4 h-4" /> OpenAI Costs (30d)</CardTitle></CardHeader>
          <CardContent><div className="text-3xl font-bold text-amber-500">$342.18</div><p className="text-xs text-zinc-500 mt-1">~$11.40/day</p></CardContent>
        </Card>
        <Card className="bg-zinc-900 border-zinc-800">
          <CardHeader className="pb-2"><CardTitle className="text-sm text-zinc-400 flex items-center gap-1"><Zap className="w-4 h-4" /> Cache Hit Rate</CardTitle></CardHeader>
          <CardContent><div className="text-3xl font-bold text-emerald-500">73%</div><p className="text-xs text-zinc-500 mt-1">Redis cache efficiency</p></CardContent>
        </Card>
        <Card className="bg-zinc-900 border-zinc-800">
          <CardHeader className="pb-2"><CardTitle className="text-sm text-zinc-400 flex items-center gap-1"><BarChart3 className="w-4 h-4" /> API Calls (30d)</CardTitle></CardHeader>
          <CardContent><div className="text-3xl font-bold text-white">12,847</div><p className="text-xs text-zinc-500 mt-1">Match + Brief generation</p></CardContent>
        </Card>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <Card className="bg-zinc-900 border-zinc-800">
          <CardHeader>
            <CardTitle className="text-zinc-100">Match Score Distribution</CardTitle>
            <CardDescription className="text-zinc-400">How AI match scores are distributed across the platform.</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {[
                { range: '90-100%', count: 234, pct: 18, color: 'bg-emerald-500' },
                { range: '80-89%', count: 456, pct: 36, color: 'bg-indigo-500' },
                { range: '70-79%', count: 312, pct: 24, color: 'bg-amber-500' },
                { range: '60-69%', count: 189, pct: 15, color: 'bg-orange-500' },
                { range: '<60%', count: 93, pct: 7, color: 'bg-red-500' },
              ].map((row) => (
                <div key={row.range} className="flex items-center gap-3">
                  <span className="text-sm text-zinc-400 w-20">{row.range}</span>
                  <div className="flex-1 bg-zinc-800 rounded-full h-3 overflow-hidden">
                    <div className={`h-full rounded-full ${row.color}`} style={{ width: `${row.pct}%` }} />
                  </div>
                  <span className="text-sm text-zinc-300 w-16 text-right">{row.count}</span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        <Card className="bg-zinc-900 border-zinc-800">
          <CardHeader>
            <CardTitle className="text-zinc-100">Top Performing Niches</CardTitle>
            <CardDescription className="text-zinc-400">Average AI match scores by influencer niche.</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {[
                { niche: 'Fashion', avg: 87, color: 'bg-pink-500' },
                { niche: 'Technology', avg: 84, color: 'bg-blue-500' },
                { niche: 'Food & Cooking', avg: 82, color: 'bg-amber-500' },
                { niche: 'Fitness', avg: 79, color: 'bg-emerald-500' },
                { niche: 'Travel', avg: 76, color: 'bg-cyan-500' },
                { niche: 'Gaming', avg: 74, color: 'bg-violet-500' },
              ].map((row) => (
                <div key={row.niche} className="flex items-center gap-3">
                  <span className="text-sm text-zinc-400 w-28">{row.niche}</span>
                  <div className="flex-1 bg-zinc-800 rounded-full h-3 overflow-hidden">
                    <div className={`h-full rounded-full ${row.color}`} style={{ width: `${row.avg}%` }} />
                  </div>
                  <span className="text-sm text-zinc-300 w-12 text-right">{row.avg}%</span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
