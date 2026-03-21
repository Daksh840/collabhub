import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { DollarSign, AlertTriangle, ArrowUpRight } from "lucide-react"

const transactions = [
  { id: "TXN-9001", type: "escrow_hold", campaign: "Summer Collection", from: "LuxStyle", amount: "$5,000", status: "held", date: "2024-05-12" },
  { id: "TXN-9002", type: "release", campaign: "Tech Review", from: "GadgetCo", amount: "$1,500", status: "completed", date: "2024-05-11" },
  { id: "TXN-9003", type: "refund", campaign: "Fitness Challenge", from: "ActiveWear", amount: "$3,200", status: "completed", date: "2024-05-10" },
  { id: "TXN-9004", type: "subscription", campaign: "—", from: "BrandX", amount: "$99/mo", status: "active", date: "2024-05-09" },
  { id: "TXN-9005", type: "release", campaign: "Gaming Collab", from: "PlayHub", amount: "$800", status: "failed", date: "2024-05-08" },
]

export default function PaymentsPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight text-white mb-2">Payment Oversight</h1>
        <p className="text-zinc-400">Monitor escrow, releases, refunds, subscription payments, and platform fee revenue.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card className="bg-zinc-900 border-zinc-800"><CardHeader className="pb-2"><CardTitle className="text-sm text-zinc-400">In Escrow</CardTitle></CardHeader><CardContent><div className="text-2xl font-bold text-indigo-400">$134,200</div></CardContent></Card>
        <Card className="bg-zinc-900 border-zinc-800"><CardHeader className="pb-2"><CardTitle className="text-sm text-zinc-400">Released (30d)</CardTitle></CardHeader><CardContent><div className="text-2xl font-bold text-emerald-500">$89,400</div></CardContent></Card>
        <Card className="bg-zinc-900 border-zinc-800"><CardHeader className="pb-2"><CardTitle className="text-sm text-zinc-400">Platform Fees (30d)</CardTitle></CardHeader><CardContent><div className="text-2xl font-bold text-amber-500">$8,940</div></CardContent></Card>
        <Card className="bg-zinc-900 border-zinc-800"><CardHeader className="pb-2"><CardTitle className="text-sm text-red-500 flex items-center gap-1"><AlertTriangle className="w-3 h-3" /> Failed</CardTitle></CardHeader><CardContent><div className="text-2xl font-bold text-red-500">3</div></CardContent></Card>
      </div>

      <Card className="bg-zinc-900 border-zinc-800">
        <CardHeader>
          <CardTitle className="text-zinc-100">Recent Transactions</CardTitle>
          <CardDescription className="text-zinc-400">All payment activity across the platform.</CardDescription>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow><TableHead className="text-zinc-400">ID</TableHead><TableHead className="text-zinc-400">Type</TableHead><TableHead className="text-zinc-400">Campaign</TableHead><TableHead className="text-zinc-400">From</TableHead><TableHead className="text-zinc-400">Amount</TableHead><TableHead className="text-zinc-400">Status</TableHead><TableHead className="text-zinc-400 text-right">Actions</TableHead></TableRow>
            </TableHeader>
            <TableBody>
              {transactions.map((t) => (
                <TableRow key={t.id}>
                  <TableCell className="font-medium text-zinc-300">{t.id}<div className="text-xs text-zinc-500">{t.date}</div></TableCell>
                  <TableCell><Badge variant="outline" className="capitalize border-zinc-700 text-zinc-300">{t.type.replace('_', ' ')}</Badge></TableCell>
                  <TableCell className="text-zinc-300">{t.campaign}</TableCell>
                  <TableCell className="text-zinc-300">{t.from}</TableCell>
                  <TableCell className="font-semibold text-zinc-100">{t.amount}</TableCell>
                  <TableCell>
                    <Badge variant="secondary" className={`capitalize ${t.status === 'completed' || t.status === 'active' ? 'bg-emerald-500/10 text-emerald-500' : t.status === 'held' ? 'bg-indigo-500/10 text-indigo-400' : 'bg-red-500/10 text-red-500'}`}>{t.status}</Badge>
                  </TableCell>
                  <TableCell className="text-right">
                    {t.status === 'failed' && <Button variant="outline" size="sm" className="bg-zinc-800 border-zinc-700 text-white hover:bg-zinc-700">Retry</Button>}
                    {t.status === 'held' && <Button variant="outline" size="sm" className="bg-zinc-800 border-zinc-700 text-white hover:bg-zinc-700">Release</Button>}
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
