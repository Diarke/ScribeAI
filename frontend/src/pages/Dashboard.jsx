import { Link, useNavigate } from "react-router-dom"
import { Upload } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import {
  Table,
  TableHeader,
  TableBody,
  TableRow,
  TableHead,
  TableCell,
} from "@/components/ui/table"
import PageHeader from "@/components/PageHeader"
import { calls, getClientById, statusVariants } from "@/data/mockData"

export default function Dashboard() {
  const navigate = useNavigate()

  return (
    <>
      <PageHeader
        items={[{ label: "Звонки" }]}
        actions={
          <Button asChild>
            <Link to="/upload">
              <Upload className="size-4" />
              Загрузить звонок
            </Link>
          </Button>
        }
      />

      <main className="flex-1 px-8 py-6">
        <div className="rounded-xl border bg-card">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Клиент</TableHead>
                <TableHead>Дата</TableHead>
                <TableHead>Длительность</TableHead>
                <TableHead>Статус</TableHead>
                <TableHead>Бюджет клиента</TableHead>
                <TableHead className="text-right">Действие</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {calls.map((call) => {
                const client = getClientById(call.clientId)

                return (
                  <TableRow
                    key={call.id}
                    className="cursor-pointer"
                    onClick={() => navigate(`/clients/${client.id}`)}
                  >
                    <TableCell className="font-medium">{client.name}</TableCell>
                    <TableCell>{call.date}</TableCell>
                    <TableCell>{call.duration}</TableCell>
                    <TableCell>
                      <Badge variant={statusVariants[call.status]}>{call.status}</Badge>
                    </TableCell>
                    <TableCell>{client.budget}</TableCell>
                    <TableCell className="text-right">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={(event) => {
                          event.stopPropagation()
                          navigate(`/clients/${client.id}`)
                        }}
                      >
                        Открыть
                      </Button>
                    </TableCell>
                  </TableRow>
                )
              })}
            </TableBody>
          </Table>
        </div>
      </main>
    </>
  )
}
