import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { AlertCircle, CheckCircle, Clock } from "lucide-react"

const disputes = [
  {
    id: "DSP-1029",
    campaign: "Summer Vlogs 2024",
    influencer: "Beaches & Vibes",
    brand: "SunCompany",
    amount: "$2,500",
    status: "open",
    reason: "Deliverables not met according to brief.",
    date: "2024-05-12",
  },
  {
    id: "DSP-1030",
    campaign: "Tech Review - Pro Max Headset",
    influencer: "TechGeek",
    brand: "AudioPro",
    amount: "$800",
    status: "resolved",
    reason: "Late submission due to shipping delay.",
    date: "2024-05-10",
  },
]

export default function DisputesPage() {
  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-white mb-2">Dispute Resolution</h1>
          <p className="text-zinc-400">Review open disputes, assess evidence, and act on payments.</p>
        </div>
      </div>

      <Card className="bg-zinc-900 border-zinc-800">
        <CardHeader>
          <CardTitle className="text-zinc-100">Disputes Queue</CardTitle>
          <CardDescription className="text-zinc-400">
            Open and recently resolved contract disputes.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow className="border-zinc-800 hover:bg-zinc-800/50">
                <TableHead className="text-zinc-400">ID / Date</TableHead>
                <TableHead className="text-zinc-400">Campaign / Reason</TableHead>
                <TableHead className="text-zinc-400">Parties Involved</TableHead>
                <TableHead className="text-zinc-400">Escrow</TableHead>
                <TableHead className="text-zinc-400">Status</TableHead>
                <TableHead className="text-zinc-400 text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {disputes.map((dispute) => (
                <TableRow key={dispute.id} className="border-zinc-800 hover:bg-zinc-800/50">
                  <TableCell className="font-medium text-zinc-100">
                    <div>{dispute.id}</div>
                    <div className="text-xs text-zinc-500 font-normal">{dispute.date}</div>
                  </TableCell>
                  <TableCell className="text-zinc-300">
                    <div className="font-medium">{dispute.campaign}</div>
                    <div className="text-xs text-zinc-400 mt-1 max-w-[200px] truncate">{dispute.reason}</div>
                  </TableCell>
                  <TableCell className="text-zinc-400 text-sm">
                    <div><span className="text-zinc-500">I:</span> {dispute.influencer}</div>
                    <div><span className="text-zinc-500">B:</span> {dispute.brand}</div>
                  </TableCell>
                  <TableCell className="font-semibold text-zinc-100">{dispute.amount}</TableCell>
                  <TableCell>
                    <Badge 
                      variant="secondary"
                      className={`capitalize flex w-fit items-center gap-1 ${
                        dispute.status === 'open' ? 'bg-amber-500/10 text-amber-500' :
                        'bg-emerald-500/10 text-emerald-500'
                      }`}
                    >
                      {dispute.status === 'open' ? <Clock className="w-3 h-3" /> : <CheckCircle className="w-3 h-3" />}
                      {dispute.status}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right">
                    <Button variant="outline" size="sm" className="bg-zinc-800 border-zinc-700 text-white hover:bg-zinc-700">
                      Resolve
                    </Button>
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
