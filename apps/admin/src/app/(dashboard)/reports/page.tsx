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
import { ShieldAlert, ShieldCheck } from "lucide-react"

const reports = [
  {
    id: "RPT-501",
    reporter: "FitnessGuru",
    target: "SuspiciousBrandCo",
    reason: "Brand asked for communications off-platform before contracting.",
    status: "open",
    date: "2024-05-14",
    type: "user",
  },
  {
    id: "RPT-502",
    reporter: "HealthySnacks",
    target: "Campaign #8812 - Weight Loss",
    reason: "Campaign brief violates prohibited content guidelines (unrealistic claims).",
    status: "reviewed",
    date: "2024-05-13",
    type: "campaign",
  },
]

export default function ReportsPage() {
  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-white mb-2">User Reports</h1>
          <p className="text-zinc-400">Review community reports regarding users, content, or suspicious behaviors.</p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
         <Card className="bg-zinc-900 border-zinc-800">
            <CardHeader className="pb-2">
                <CardTitle className="text-sm text-zinc-400">Open Reports</CardTitle>
            </CardHeader>
            <CardContent>
                <div className="text-3xl font-bold text-red-500">14</div>
            </CardContent>
         </Card>
         <Card className="bg-zinc-900 border-zinc-800">
            <CardHeader className="pb-2">
                <CardTitle className="text-sm text-zinc-400">Accounts Flagged</CardTitle>
            </CardHeader>
            <CardContent>
                <div className="text-3xl font-bold text-amber-500">3</div>
            </CardContent>
         </Card>
         <Card className="bg-zinc-900 border-zinc-800">
            <CardHeader className="pb-2">
                <CardTitle className="text-sm text-zinc-400">Resolved (30d)</CardTitle>
            </CardHeader>
            <CardContent>
                <div className="text-3xl font-bold text-emerald-500">128</div>
            </CardContent>
         </Card>
      </div>

      <Card className="bg-zinc-900 border-zinc-800">
        <CardHeader>
          <CardTitle className="text-zinc-100">Recent Reports</CardTitle>
          <CardDescription className="text-zinc-400">
            Action required on the following platform reports.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow className="border-zinc-800 hover:bg-zinc-800/50">
                <TableHead className="text-zinc-400">ID</TableHead>
                <TableHead className="text-zinc-400">Reporter & Target</TableHead>
                <TableHead className="text-zinc-400">Reason</TableHead>
                <TableHead className="text-zinc-400">Status</TableHead>
                <TableHead className="text-zinc-400 text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {reports.map((report) => (
                <TableRow key={report.id} className="border-zinc-800 hover:bg-zinc-800/50">
                  <TableCell className="font-medium text-zinc-300">
                    {report.id}
                    <div className="text-xs text-zinc-600 mt-1">{report.date}</div>
                  </TableCell>
                  <TableCell className="text-zinc-300 text-sm">
                    <div className="text-zinc-400">From: <span className="text-white">{report.reporter}</span></div>
                    <div className="text-zinc-400">Against: <span className="text-red-400">{report.target}</span></div>
                  </TableCell>
                  <TableCell>
                    <p className="text-sm text-zinc-300 max-w-sm truncate">{report.reason}</p>
                  </TableCell>
                  <TableCell>
                    <Badge 
                      variant="secondary"
                      className={`capitalize flex w-fit items-center gap-1 ${
                        report.status === 'open' ? 'bg-red-500/10 text-red-500' :
                        'bg-zinc-800 text-zinc-400'
                      }`}
                    >
                      {report.status === 'open' ? <ShieldAlert className="w-3 h-3" /> : <ShieldCheck className="w-3 h-3" />}
                      {report.status}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right">
                    <Button variant="outline" size="sm" className="bg-zinc-800 border-zinc-700 text-white hover:bg-zinc-700">
                      Investigate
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
