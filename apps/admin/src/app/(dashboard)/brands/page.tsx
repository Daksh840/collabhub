import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Building2, ExternalLink, CreditCard } from "lucide-react"

const brands = [
  { id: "BRD-01", name: "LuxStyle", email: "contact@luxstyle.com", plan: "Growth", campaigns: 15, totalSpent: "$48,000", status: "active", joined: "2023-06-12" },
  { id: "BRD-02", name: "GadgetCo", email: "hello@gadgetco.io", plan: "Starter", campaigns: 4, totalSpent: "$6,200", status: "active", joined: "2023-11-05" },
  { id: "BRD-03", name: "ActiveWear", email: "brand@activewear.com", plan: "Agency", campaigns: 32, totalSpent: "$112,000", status: "active", joined: "2023-01-20" },
  { id: "BRD-04", name: "SuspiciousBrandCo", email: "info@shady.biz", plan: "Free", campaigns: 0, totalSpent: "$0", status: "flagged", joined: "2024-05-01" },
]

export default function BrandsPage() {
  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-white mb-2">Brand Management</h1>
          <p className="text-zinc-400">View subscriptions, campaign history, payment records, and manually adjust tiers.</p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card className="bg-zinc-900 border-zinc-800"><CardHeader className="pb-2"><CardTitle className="text-sm text-zinc-400">Total Brands</CardTitle></CardHeader><CardContent><div className="text-3xl font-bold text-white">328</div></CardContent></Card>
        <Card className="bg-zinc-900 border-zinc-800"><CardHeader className="pb-2"><CardTitle className="text-sm text-zinc-400">Paid Plans</CardTitle></CardHeader><CardContent><div className="text-3xl font-bold text-emerald-500">186</div></CardContent></Card>
        <Card className="bg-zinc-900 border-zinc-800"><CardHeader className="pb-2"><CardTitle className="text-sm text-zinc-400">Monthly Revenue</CardTitle></CardHeader><CardContent><div className="text-3xl font-bold text-indigo-400">$18,600</div></CardContent></Card>
        <Card className="bg-zinc-900 border-zinc-800"><CardHeader className="pb-2"><CardTitle className="text-sm text-zinc-400">Flagged</CardTitle></CardHeader><CardContent><div className="text-3xl font-bold text-red-500">2</div></CardContent></Card>
      </div>

      <Card className="bg-zinc-900 border-zinc-800">
        <CardHeader>
          <CardTitle className="text-zinc-100">Brand Directory</CardTitle>
          <CardDescription className="text-zinc-400">All registered brands on CollabHub.</CardDescription>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow><TableHead className="text-zinc-400">Brand</TableHead><TableHead className="text-zinc-400">Plan</TableHead><TableHead className="text-zinc-400">Campaigns</TableHead><TableHead className="text-zinc-400">Total Spent</TableHead><TableHead className="text-zinc-400">Status</TableHead><TableHead className="text-zinc-400">Joined</TableHead><TableHead className="text-zinc-400 text-right">Actions</TableHead></TableRow>
            </TableHeader>
            <TableBody>
              {brands.map((b) => (
                <TableRow key={b.id}>
                  <TableCell className="font-medium text-zinc-100">
                    <div className="flex items-center gap-2"><Building2 className="w-4 h-4 text-zinc-500" />{b.name}</div>
                    <div className="text-xs text-zinc-500">{b.email}</div>
                  </TableCell>
                  <TableCell><Badge variant="outline" className={`capitalize border-zinc-700 ${b.plan === 'Agency' ? 'text-indigo-400 border-indigo-500/30' : b.plan === 'Growth' ? 'text-emerald-400 border-emerald-500/30' : 'text-zinc-300'}`}>{b.plan}</Badge></TableCell>
                  <TableCell className="text-zinc-300">{b.campaigns}</TableCell>
                  <TableCell className="font-semibold text-zinc-100">{b.totalSpent}</TableCell>
                  <TableCell>
                    <Badge variant="secondary" className={`capitalize ${b.status === 'active' ? 'bg-emerald-500/10 text-emerald-500' : 'bg-red-500/10 text-red-500'}`}>{b.status}</Badge>
                  </TableCell>
                  <TableCell className="text-zinc-400 text-sm">{b.joined}</TableCell>
                  <TableCell className="text-right space-x-2">
                    <Button variant="ghost" size="icon" className="text-zinc-400 hover:text-white"><CreditCard className="w-4 h-4" /></Button>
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
