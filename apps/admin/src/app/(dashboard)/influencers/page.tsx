import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Star, ExternalLink, ShieldCheck } from "lucide-react"

const influencers = [
  { id: "INF-01", name: "Alex Creator", handle: "@alexcreates", followers: "125K", niche: "Fashion", verified: true, matchScore: 94, campaigns: 12, status: "active" },
  { id: "INF-02", name: "TechGeek", handle: "@techgeekreviews", followers: "340K", niche: "Technology", verified: true, matchScore: 88, campaigns: 7, status: "active" },
  { id: "INF-03", name: "FitnessGuru", handle: "@fitgurulife", followers: "89K", niche: "Fitness", verified: false, matchScore: 76, campaigns: 3, status: "pending_review" },
  { id: "INF-04", name: "CookingWithLove", handle: "@cookwithlove", followers: "210K", niche: "Food", verified: true, matchScore: 91, campaigns: 9, status: "active" },
]

export default function InfluencersPage() {
  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-white mb-2">Influencer Management</h1>
          <p className="text-zinc-400">Verify profiles, review applications, and override AI match scores.</p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card className="bg-zinc-900 border-zinc-800"><CardHeader className="pb-2"><CardTitle className="text-sm text-zinc-400">Total Influencers</CardTitle></CardHeader><CardContent><div className="text-3xl font-bold text-white">1,284</div></CardContent></Card>
        <Card className="bg-zinc-900 border-zinc-800"><CardHeader className="pb-2"><CardTitle className="text-sm text-zinc-400">Verified</CardTitle></CardHeader><CardContent><div className="text-3xl font-bold text-emerald-500">892</div></CardContent></Card>
        <Card className="bg-zinc-900 border-zinc-800"><CardHeader className="pb-2"><CardTitle className="text-sm text-zinc-400">Pending Review</CardTitle></CardHeader><CardContent><div className="text-3xl font-bold text-amber-500">47</div></CardContent></Card>
        <Card className="bg-zinc-900 border-zinc-800"><CardHeader className="pb-2"><CardTitle className="text-sm text-zinc-400">Avg Match Score</CardTitle></CardHeader><CardContent><div className="text-3xl font-bold text-indigo-400">82%</div></CardContent></Card>
      </div>

      <Card className="bg-zinc-900 border-zinc-800">
        <CardHeader>
          <CardTitle className="text-zinc-100">Influencer Directory</CardTitle>
          <CardDescription className="text-zinc-400">Manage all creator profiles on the platform.</CardDescription>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow><TableHead className="text-zinc-400">Name</TableHead><TableHead className="text-zinc-400">Niche</TableHead><TableHead className="text-zinc-400">Followers</TableHead><TableHead className="text-zinc-400">AI Score</TableHead><TableHead className="text-zinc-400">Campaigns</TableHead><TableHead className="text-zinc-400">Status</TableHead><TableHead className="text-zinc-400 text-right">Actions</TableHead></TableRow>
            </TableHeader>
            <TableBody>
              {influencers.map((inf) => (
                <TableRow key={inf.id}>
                  <TableCell className="font-medium text-zinc-100">
                    <div className="flex items-center gap-2">
                      {inf.name}
                      {inf.verified && <ShieldCheck className="w-4 h-4 text-indigo-500" />}
                    </div>
                    <div className="text-xs text-zinc-500">{inf.handle}</div>
                  </TableCell>
                  <TableCell><Badge variant="outline" className="border-zinc-700 text-zinc-300">{inf.niche}</Badge></TableCell>
                  <TableCell className="text-zinc-300">{inf.followers}</TableCell>
                  <TableCell>
                    <div className="flex items-center gap-1">
                      <Star className="w-3 h-3 text-amber-500" />
                      <span className="text-zinc-100 font-medium">{inf.matchScore}%</span>
                    </div>
                  </TableCell>
                  <TableCell className="text-zinc-300">{inf.campaigns}</TableCell>
                  <TableCell>
                    <Badge variant="secondary" className={`capitalize ${inf.status === 'active' ? 'bg-emerald-500/10 text-emerald-500' : 'bg-amber-500/10 text-amber-500'}`}>
                      {inf.status.replace('_', ' ')}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right space-x-2">
                    {!inf.verified && <Button variant="outline" size="sm" className="bg-zinc-800 border-zinc-700 text-white hover:bg-zinc-700">Verify</Button>}
                    <Button variant="ghost" size="icon" className="text-zinc-400 hover:text-white"><ExternalLink className="w-4 h-4" /></Button>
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
