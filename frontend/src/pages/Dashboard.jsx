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
import DashboardSidebar from "@/components/DashboardSidebar"

const statusVariants = {
  "Обработан": "success",
  "В обработке": "warning",
  "Ошибка": "destructive",
}

const calls = [
  { id: 1, client: "Алдияр Нурланов", date: "22.07.2026", duration: "18:42", status: "Обработан", budget: "₸ 4 200 000" },
  { id: 2, client: "ТОО «Каспий Строй»", date: "22.07.2026", duration: "26:15", status: "Обработан", budget: "₸ 12 500 000" },
  { id: 3, client: "Динара Ахметова", date: "21.07.2026", duration: "09:33", status: "В обработке", budget: "—" },
  { id: 4, client: "Ержан Ситников", date: "21.07.2026", duration: "14:07", status: "Обработан", budget: "₸ 2 800 000" },
  { id: 5, client: "ИП Смагулов", date: "20.07.2026", duration: "05:51", status: "Ошибка", budget: "—" },
  { id: 6, client: "Гульнара Байжанова", date: "19.07.2026", duration: "31:20", status: "Обработан", budget: "₸ 7 100 000" },
  { id: 7, client: "ТОО «АлматыИнвест»", date: "18.07.2026", duration: "22:04", status: "В обработке", budget: "₸ 15 000 000" },
  { id: 8, client: "Марат Кенжебаев", date: "17.07.2026", duration: "11:29", status: "Обработан", budget: "₸ 3 450 000" },
]

export default function Dashboard() {
  const navigate = useNavigate()

  return (
    <div className="flex min-h-screen">
      <DashboardSidebar />

      <div className="flex flex-1 flex-col">
        <header className="flex items-center justify-between border-b px-8 py-5">
          <h1 className="text-2xl font-semibold tracking-tight">Звонки</h1>
          <Button asChild>
            <Link to="/upload">
              <Upload className="size-4" />
              Загрузить звонок
            </Link>
          </Button>
        </header>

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
                {calls.map((call) => (
                  <TableRow
                    key={call.id}
                    className="cursor-pointer"
                    onClick={() => navigate(`/calls/${call.id}`)}
                  >
                    <TableCell className="font-medium">{call.client}</TableCell>
                    <TableCell>{call.date}</TableCell>
                    <TableCell>{call.duration}</TableCell>
                    <TableCell>
                      <Badge variant={statusVariants[call.status]}>{call.status}</Badge>
                    </TableCell>
                    <TableCell>{call.budget}</TableCell>
                    <TableCell className="text-right">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={(event) => {
                          event.stopPropagation()
                          navigate(`/calls/${call.id}`)
                        }}
                      >
                        Открыть
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </main>
      </div>
    </div>
  )
}
