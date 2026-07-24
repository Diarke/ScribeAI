import { useMemo, useState } from "react"
import { Link, useNavigate } from "react-router-dom"
import { parse } from "date-fns"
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
import {
  calls,
  clients,
  getClientById,
  statusVariants,
  toggleFavorite,
  parseBudget,
  parseDuration,
} from "@/data/mockData"

const statusOptions = ["Все", "Обработан", "В обработке", "Ошибка"]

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

  const [favoriteIds, setFavoriteIds] = useState(
    () => new Set(clients.filter((c) => c.favorite).map((c) => c.id))
  )
  const [searchQuery, setSearchQuery] = useState("")
  const [onlyFavorites, setOnlyFavorites] = useState(false)
  const [statusFilter, setStatusFilter] = useState("Все")
  const [sort, setSort] = useState({ key: null, direction: "asc" })

  function handleSort(key) {
    setSort((prev) => {
      if (prev.key !== key) return { key, direction: "asc" }
      return { key, direction: prev.direction === "asc" ? "desc" : "asc" }
    })
  }

  function handleToggleFavorite(clientId, event) {
    event.stopPropagation()
    toggleFavorite(clientId)
    setFavoriteIds(new Set(clients.filter((c) => c.favorite).map((c) => c.id)))
  }

  const rows = useMemo(() => {
    let result = calls.map((call) => ({ call, client: getClientById(call.clientId) }))

    const query = searchQuery.trim().toLowerCase()
    if (query) {
      result = result.filter(({ client }) => client.name.toLowerCase().includes(query))
    }

    if (onlyFavorites) {
      result = result.filter(({ client }) => favoriteIds.has(client.id))
    }

    if (statusFilter !== "Все") {
      result = result.filter(({ call }) => call.status === statusFilter)
    }

    if (sort.key) {
      const dir = sort.direction === "asc" ? 1 : -1
      result = [...result].sort((a, b) => {
        switch (sort.key) {
          case "name":
            return a.client.name.localeCompare(b.client.name) * dir
          case "date":
            return (
              (parse(a.call.date, "dd.MM.yyyy", new Date()) -
                parse(b.call.date, "dd.MM.yyyy", new Date())) *
              dir
            )
          case "duration":
            return (parseDuration(a.call.duration) - parseDuration(b.call.duration)) * dir
          case "budget":
            return (parseBudget(a.client.budget) - parseBudget(b.client.budget)) * dir
          default:
            return 0
        }
      })
    }

    return result
  }, [searchQuery, onlyFavorites, statusFilter, sort, favoriteIds])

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
                Статус: {statusFilter}
                <ChevronDown className="size-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start">
              <DropdownMenuRadioGroup value={statusFilter} onValueChange={setStatusFilter}>
                {statusOptions.map((status) => (
                  <DropdownMenuRadioItem key={status} value={status}>
                    {status}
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
              {rows.length === 0 && (
                <TableRow>
                  <TableCell colSpan={7} className="text-center text-sm text-muted-foreground">
                    Ничего не найдено
                  </TableCell>
                </TableRow>
              )}
              {rows.map(({ call, client }) => (
                <TableRow
                  key={call.id}
                  className="cursor-pointer"
                  onClick={() => navigate(`/clients/${client.id}`)}
                >
                  <TableCell>
                    <button
                      type="button"
                      onClick={(event) => handleToggleFavorite(client.id, event)}
                      aria-label={
                        favoriteIds.has(client.id) ? "Убрать из избранного" : "В избранное"
                      }
                      className="flex items-center justify-center rounded-md p-1 text-slate-300 transition-colors hover:text-amber-400"
                    >
                      <Star
                        className={cn(
                          "size-4",
                          favoriteIds.has(client.id) && "fill-amber-400 text-amber-400"
                        )}
                      />
                    </button>
                  </TableCell>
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
              ))}
            </TableBody>
          </Table>
        </div>
      </main>
    </>
  )
}
