import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Flag, MoreHorizontal, Pause, CheckCircle } from "lucide-react"

const campaigns = [
  { id: "C-2201", title: "Summer Fashion Haul", brand: "LuxStyle", status: "active", influencers: 8, budget: "$12,000", created: "2024-04-01" },
  { id: "C-2202", title: "Tech Review Series", brand: "GadgetCo", status: "flagged", influencers: 3, budget: "$4,500", created: "2024-04-15" },
  { id: "C-2203", title: "Fitness 30-Day Challenge", brand: "ActiveWear", status: "completed", influencers: 12, budget: "$18,000", created: "2024-03-10" },
  { id: "C-2204", title: "Holiday Giveaway", brand: "TreatBox", status: "paused", influencers: 5, budget: "$7,200", created: "2024-05-01" },
]

export default function CampaignsPage() {
  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-white mb-2">Campaign Moderation</h1>
          <p className="text-zinc-400">Monitor, flag, pause, or force-complete campaigns across the platform.</p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card className="bg-zinc-900 border-zinc-800"><CardHeader className="pb-2"><CardTitle className="text-sm text-zinc-400">Active</CardTitle></CardHeader><CardContent><div className="text-3xl font-bold text-emerald-500">142</div></CardContent></Card>
        <Card className="bg-zinc-900 border-zinc-800"><CardHeader className="pb-2"><CardTitle className="text-sm text-zinc-400">Flagged</CardTitle></CardHeader><CardContent><div className="text-3xl font-bold text-red-500">3</div></CardContent></Card>
        <Card className="bg-zinc-900 border-zinc-800"><CardHeader className="pb-2"><CardTitle className="text-sm text-zinc-400">Paused</CardTitle></CardHeader><CardContent><div className="text-3xl font-bold text-amber-500">7</div></CardContent></Card>
        <Card className="bg-zinc-900 border-zinc-800"><CardHeader className="pb-2"><CardTitle className="text-sm text-zinc-400">Completed</CardTitle></CardHeader><CardContent><div className="text-3xl font-bold text-zinc-400">891</div></CardContent></Card>
      </div>

      <Card className="bg-zinc-900 border-zinc-800">
        <CardHeader>
          <CardTitle className="text-zinc-100">All Campaigns</CardTitle>
          <CardDescription className="text-zinc-400">View and action all campaigns on the platform.</CardDescription>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow><TableHead className="text-zinc-400">ID</TableHead><TableHead className="text-zinc-400">Campaign</TableHead><TableHead className="text-zinc-400">Brand</TableHead><TableHead className="text-zinc-400">Influencers</TableHead><TableHead className="text-zinc-400">Budget</TableHead><TableHead className="text-zinc-400">Status</TableHead><TableHead className="text-zinc-400 text-right">Actions</TableHead></TableRow>
            </TableHeader>
            <TableBody>
              {campaigns.map((c) => (
                <TableRow key={c.id}>
                  <TableCell className="font-medium text-zinc-300">{c.id}</TableCell>
                  <TableCell className="text-zinc-100 font-medium">{c.title}</TableCell>
                  <TableCell className="text-zinc-300">{c.brand}</TableCell>
                  <TableCell className="text-zinc-300">{c.influencers}</TableCell>
                  <TableCell className="text-zinc-300">{c.budget}</TableCell>
                  <TableCell>
                    <Badge variant="secondary" className={`capitalize ${c.status === 'active' ? 'bg-emerald-500/10 text-emerald-500' : c.status === 'flagged' ? 'bg-red-500/10 text-red-500' : c.status === 'paused' ? 'bg-amber-500/10 text-amber-500' : 'bg-zinc-800 text-zinc-400'}`}>
                      {c.status}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right space-x-2">
                    <Button variant="ghost" size="icon" className="text-zinc-400 hover:text-white"><Flag className="w-4 h-4" /></Button>
                    <Button variant="ghost" size="icon" className="text-zinc-400 hover:text-white"><Pause className="w-4 h-4" /></Button>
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
