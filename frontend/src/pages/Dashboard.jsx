import { useMemo, useState } from "react"
import { Link, useNavigate } from "react-router-dom"
import { parseISO } from "date-fns"
import { useQueries, useQuery, useQueryClient } from "@tanstack/react-query"
import {
  Upload,
  Search,
  Star,
  ArrowUp,
  ArrowDown,
  ArrowUpDown,
  ChevronDown,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { Skeleton } from "@/components/ui/skeleton"
import {
  Table,
  TableHeader,
  TableBody,
  TableRow,
  TableHead,
  TableCell,
} from "@/components/ui/table"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuTrigger,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
} from "@/components/ui/dropdown-menu"
import PageHeader from "@/components/PageHeader"
import { cn } from "@/lib/utils"
import { api } from "@/lib/api"

const statusVariants = {
  completed: "success",
  processing: "warning",
  pending: "warning",
  error: "destructive",
}

const statusLabels = {
  completed: "Обработан",
  processing: "В обработке",
  pending: "В обработке",
  error: "Ошибка",
}

const statusOptions = [
  { value: "all", label: "Все" },
  { value: "completed", label: "Обработан" },
  { value: "processing", label: "В обработке" },
  { value: "error", label: "Ошибка" },
]

function formatBudget(analysis) {
  if (!analysis || (analysis.budget_min == null && analysis.budget_max == null)) return "—"
  const min = analysis.budget_min
  const max = analysis.budget_max
  if (min != null && max != null && min !== max) {
    return `₸ ${min.toLocaleString("ru-RU")} – ${max.toLocaleString("ru-RU")}`
  }
  return `₸ ${(max ?? min).toLocaleString("ru-RU")}`
}

function budgetValue(analysis) {
  if (!analysis) return 0
  return analysis.budget_max ?? analysis.budget_min ?? 0
}

function SortButton({ label, sortKey, sort, onSort }) {
  const active = sort.key === sortKey
  const Icon = active ? (sort.direction === "asc" ? ArrowUp : ArrowDown) : ArrowUpDown

  return (
    <button
      type="button"
      onClick={() => onSort(sortKey)}
      className={cn(
        "inline-flex items-center gap-1 transition-colors hover:text-slate-800",
        active && "text-slate-800"
      )}
    >
      {label}
      <Icon className={cn("size-3.5", !active && "text-slate-300")} />
    </button>
  )
}

export default function Dashboard() {
  const navigate = useNavigate()
  const queryClient = useQueryClient()

  const [searchQuery, setSearchQuery] = useState("")
  const [onlyFavorites, setOnlyFavorites] = useState(false)
  const [statusFilter, setStatusFilter] = useState("all")
  const [sort, setSort] = useState({ key: null, direction: "asc" })

  const clientsQuery = useQuery({
    queryKey: ["clients"],
    queryFn: () => api.get("/clients"),
    staleTime: 30_000,
  })

  const clientIds = (clientsQuery.data ?? []).map((c) => c.id)
  const detailQueries = useQueries({
    queries: clientIds.map((id) => ({
      queryKey: ["client", id],
      queryFn: () => api.get(`/clients/${id}`),
      staleTime: 30_000,
      enabled: Boolean(clientsQuery.data),
    })),
  })

  const isLoading = clientsQuery.isLoading || (clientIds.length > 0 && detailQueries.some((q) => q.isLoading))

  const rows = useMemo(() => {
    const nextRows = []
    detailQueries.forEach((q) => {
      if (!q.data) return
      q.data.calls.forEach((call) => {
        nextRows.push({ call, client: q.data })
      })
    })
    return nextRows
  }, [detailQueries])

  async function handleToggleFavorite(clientId, event) {
    event.stopPropagation()
    queryClient.setQueryData(["client", clientId], (prev) =>
      prev ? { ...prev, is_favorite: !prev.is_favorite } : prev
    )
    try {
      await api.patch(`/clients/${clientId}/favorite`)
      queryClient.invalidateQueries({ queryKey: ["client", clientId] })
      queryClient.invalidateQueries({ queryKey: ["clients"] })
    } catch {
      queryClient.setQueryData(["client", clientId], (prev) =>
        prev ? { ...prev, is_favorite: !prev.is_favorite } : prev
      )
    }
  }

  const filteredRows = useMemo(() => {
    let result = rows

    const query = searchQuery.trim().toLowerCase()
    if (query) {
      result = result.filter(({ client }) => client.company_name.toLowerCase().includes(query))
    }

    if (onlyFavorites) {
      result = result.filter(({ client }) => client.is_favorite)
    }

    if (statusFilter !== "all") {
      result = result.filter(({ call }) => call.status === statusFilter)
    }

    if (sort.key) {
      const dir = sort.direction === "asc" ? 1 : -1
      result = [...result].sort((a, b) => {
        switch (sort.key) {
          case "name":
            return a.client.company_name.localeCompare(b.client.company_name) * dir
          case "date":
            return (parseISO(a.call.call_date) - parseISO(b.call.call_date)) * dir
          case "duration":
            return ((a.call.duration_seconds ?? 0) - (b.call.duration_seconds ?? 0)) * dir
          case "budget":
            return (budgetValue(a.client.latest_analysis) - budgetValue(b.client.latest_analysis)) * dir
          default:
            return 0
        }
      })
    }

    return result
  }, [rows, searchQuery, onlyFavorites, statusFilter, sort])

  function handleSort(key) {
    setSort((prev) => {
      if (prev.key !== key) return { key, direction: "asc" }
      return { key, direction: prev.direction === "asc" ? "desc" : "asc" }
    })
  }

  const statusFilterLabel = statusOptions.find((o) => o.value === statusFilter)?.label ?? "Все"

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
        <div className="mb-4 flex flex-wrap items-center gap-3">
          <div className="relative w-full max-w-xs">
            <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Поиск по имени клиента..."
              className="pl-9"
            />
          </div>

          <Button
            variant={onlyFavorites ? "default" : "outline"}
            size="sm"
            onClick={() => setOnlyFavorites((prev) => !prev)}
          >
            <Star className={cn("size-4", onlyFavorites && "fill-current")} />
            Только избранные
          </Button>

          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline" size="sm">
                Статус: {statusFilterLabel}
                <ChevronDown className="size-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start">
              <DropdownMenuRadioGroup value={statusFilter} onValueChange={setStatusFilter}>
                {statusOptions.map((status) => (
                  <DropdownMenuRadioItem key={status.value} value={status.value}>
                    {status.label}
                  </DropdownMenuRadioItem>
                ))}
              </DropdownMenuRadioGroup>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>

        <div className="rounded-xl border bg-card">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-10" />
                <TableHead>
                  <SortButton label="Клиент" sortKey="name" sort={sort} onSort={handleSort} />
                </TableHead>
                <TableHead>
                  <SortButton label="Дата" sortKey="date" sort={sort} onSort={handleSort} />
                </TableHead>
                <TableHead>
                  <SortButton
                    label="Длительность"
                    sortKey="duration"
                    sort={sort}
                    onSort={handleSort}
                  />
                </TableHead>
                <TableHead>Статус</TableHead>
                <TableHead>
                  <SortButton
                    label="Бюджет клиента"
                    sortKey="budget"
                    sort={sort}
                    onSort={handleSort}
                  />
                </TableHead>
                <TableHead className="text-right">Действие</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading &&
                Array.from({ length: 5 }).map((_, index) => (
                  <TableRow key={index}>
                    {Array.from({ length: 7 }).map((_, cellIndex) => (
                      <TableCell key={cellIndex}>
                        <Skeleton className="h-5 w-full max-w-32" />
                      </TableCell>
                    ))}
                  </TableRow>
                ))}

              {!isLoading && filteredRows.length === 0 && (
                <TableRow>
                  <TableCell colSpan={7} className="text-center text-sm text-muted-foreground">
                    {rows.length === 0
                      ? "Пока нет ни одного звонка — загрузите первый"
                      : "Ничего не найдено"}
                  </TableCell>
                </TableRow>
              )}

              {!isLoading &&
                filteredRows.map(({ call, client }) => (
                  <TableRow
                    key={call.id}
                    className="cursor-pointer"
                    onClick={() => navigate(`/clients/${client.id}`)}
                  >
                    <TableCell>
                      <button
                        type="button"
                        onClick={(event) => handleToggleFavorite(client.id, event)}
                        aria-label={client.is_favorite ? "Убрать из избранного" : "В избранное"}
                        className="flex items-center justify-center rounded-md p-1 text-slate-300 transition-colors hover:text-amber-400"
                      >
                        <Star
                          className={cn(
                            "size-4",
                            client.is_favorite && "fill-amber-400 text-amber-400"
                          )}
                        />
                      </button>
                    </TableCell>
                    <TableCell className="font-medium">{client.company_name}</TableCell>
                    <TableCell>{call.call_date}</TableCell>
                    <TableCell>
                      {call.duration_seconds
                        ? `${Math.floor(call.duration_seconds / 60)}:${String(call.duration_seconds % 60).padStart(2, "0")}`
                        : "—"}
                    </TableCell>
                    <TableCell>
                      <Badge variant={statusVariants[call.status]}>
                        {statusLabels[call.status]}
                      </Badge>
                    </TableCell>
                    <TableCell>{formatBudget(client.latest_analysis)}</TableCell>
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
                ))}
            </TableBody>
          </Table>
        </div>
      </main>
    </>
  )
}
