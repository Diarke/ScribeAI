import { useMemo, useState } from "react"
import { useQueries } from "@tanstack/react-query"
import { Phone, Wallet, TrendingUp, Users } from "lucide-react"
import {
  ResponsiveContainer,
  LineChart,
  Line,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  CartesianGrid,
  XAxis,
  YAxis,
  Tooltip,
  Legend,
} from "recharts"
import { Button } from "@/components/ui/button"
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import PageHeader from "@/components/PageHeader"
import { cn } from "@/lib/utils"
import { api } from "@/lib/api"

const periods = [
  { value: "7d", label: "7 дней" },
  { value: "30d", label: "30 дней" },
  { value: "90d", label: "90 дней" },
]

const statusMeta = {
  completed: { label: "Обработан", color: "#10b981" },
  processing: { label: "В обработке", color: "#f59e0b" },
  pending: { label: "В обработке", color: "#f59e0b" },
  error: { label: "Ошибка", color: "#f43f5e" },
}

function ChartTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null

  return (
    <div className="rounded-md border bg-card px-3 py-2 text-sm shadow-md">
      {label && <p className="mb-1 font-medium text-slate-800">{label}</p>}
      {payload.map((entry, index) => (
        <p key={index} className="text-slate-600">
          {entry.name}: <span className="font-medium text-slate-800">{entry.value}</span>
        </p>
      ))}
    </div>
  )
}

export default function Analytics() {
  const [period, setPeriod] = useState("30d")

  const [overviewQuery, timelineQuery, objectionsQuery, statusQuery] = useQueries({
    queries: [
      {
        queryKey: ["analytics", "overview", period],
        queryFn: () => api.get(`/analytics/overview?period=${period}`),
        staleTime: 60_000,
      },
      {
        queryKey: ["analytics", "timeline", period],
        queryFn: () => api.get(`/analytics/calls-timeline?period=${period}`),
        staleTime: 60_000,
      },
      {
        queryKey: ["analytics", "objections", period],
        queryFn: () => api.get(`/analytics/top-objections?period=${period}`),
        staleTime: 60_000,
      },
      {
        queryKey: ["analytics", "status-distribution"],
        queryFn: () => api.get(`/analytics/status-distribution`),
        staleTime: 60_000,
      },
    ],
  })

  const overview = overviewQuery.data
  const timeline = timelineQuery.data ?? []
  const objections = objectionsQuery.data ?? []
  const statusDistribution = statusQuery.data ?? []
  const isLoading =
    overviewQuery.isLoading || timelineQuery.isLoading || objectionsQuery.isLoading || statusQuery.isLoading

  const kpiCards = useMemo(
    () => [
      {
        key: "total_calls",
        label: "Всего звонков",
        icon: Phone,
        value: overview?.total_calls ?? 0,
      },
      {
        key: "avg_budget",
        label: "Средний бюджет клиента",
        icon: Wallet,
        value: overview?.avg_budget != null ? `₸ ${Math.round(overview.avg_budget).toLocaleString("ru-RU")}` : "—",
      },
      {
        key: "conversion_rate",
        label: "Конверсия в сделку",
        icon: TrendingUp,
        value: overview ? `${overview.conversion_rate}%` : "—",
      },
      {
        key: "active_clients",
        label: "Активных клиентов",
        icon: Users,
        value: overview?.active_clients ?? 0,
      },
    ],
    [overview]
  )

  const timelineData = timeline.map((point) => ({ label: point.date, calls: point.count }))
  const objectionsData = objections.map((o) => ({ name: o.objection, count: o.count }))
  const statusData = statusDistribution.map((entry) => ({
    name: statusMeta[entry.status]?.label ?? entry.status,
    value: entry.count,
    color: statusMeta[entry.status]?.color ?? "#94a3b8",
  }))
  const totalStatusCount = statusData.reduce((sum, item) => sum + item.value, 0)

  return (
    <>
      <PageHeader items={[{ label: "Аналитика" }]} />

      <main className="flex-1 px-8 py-6">
        <div className="mb-6 flex items-center justify-between">
          <h1 className="text-2xl font-semibold tracking-tight">Аналитика</h1>

          <div className="flex items-center gap-2 rounded-lg bg-slate-100 p-1">
            {periods.map((option) => (
              <Button
                key={option.value}
                type="button"
                size="sm"
                variant={period === option.value ? "default" : "ghost"}
                className={cn(period !== option.value && "text-slate-500")}
                onClick={() => setPeriod(option.value)}
              >
                {option.label}
              </Button>
            ))}
          </div>
        </div>

        <div className="mb-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {kpiCards.map(({ key, label, icon: Icon, value }) => (
            <Card key={key}>
              <CardContent className="flex items-start justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">{label}</p>
                  {isLoading ? (
                    <Skeleton className="mt-1 h-7 w-20" />
                  ) : (
                    <p className="mt-1 text-2xl font-semibold">{value}</p>
                  )}
                </div>
                <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-indigo-50">
                  <Icon className="size-4 text-indigo-600" />
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        <div className="grid gap-6 lg:grid-cols-2">
          <Card className="lg:col-span-2">
            <CardHeader>
              <CardTitle>Количество звонков</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="h-72">
                {isLoading ? (
                  <Skeleton className="h-full w-full" />
                ) : timelineData.length === 0 ? (
                  <div className="flex h-full items-center justify-center text-sm text-muted-foreground">
                    Нет данных за выбранный период
                  </div>
                ) : (
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={timelineData} margin={{ top: 4, right: 12, left: -12, bottom: 0 }}>
                      <CartesianGrid stroke="#e2e8f0" vertical={false} />
                      <XAxis
                        dataKey="label"
                        tick={{ fill: "#64748b", fontSize: 12 }}
                        axisLine={{ stroke: "#e2e8f0" }}
                        tickLine={false}
                      />
                      <YAxis
                        tick={{ fill: "#64748b", fontSize: 12 }}
                        axisLine={false}
                        tickLine={false}
                        width={32}
                        allowDecimals={false}
                      />
                      <Tooltip content={<ChartTooltip />} />
                      <Line
                        type="monotone"
                        dataKey="calls"
                        name="Звонки"
                        stroke="#6366f1"
                        strokeWidth={2}
                        dot={{ r: 3, fill: "#6366f1", strokeWidth: 0 }}
                        activeDot={{ r: 5 }}
                      />
                    </LineChart>
                  </ResponsiveContainer>
                )}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Топ-5 возражений клиентов</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="h-72">
                {isLoading ? (
                  <Skeleton className="h-full w-full" />
                ) : objectionsData.length === 0 ? (
                  <div className="flex h-full items-center justify-center text-sm text-muted-foreground">
                    Возражений пока не выявлено
                  </div>
                ) : (
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      data={objectionsData}
                      layout="vertical"
                      margin={{ top: 4, right: 16, left: 8, bottom: 0 }}
                    >
                      <CartesianGrid stroke="#e2e8f0" horizontal={false} />
                      <XAxis
                        type="number"
                        tick={{ fill: "#64748b", fontSize: 12 }}
                        axisLine={{ stroke: "#e2e8f0" }}
                        tickLine={false}
                        allowDecimals={false}
                      />
                      <YAxis
                        type="category"
                        dataKey="name"
                        tick={{ fill: "#64748b", fontSize: 11 }}
                        axisLine={false}
                        tickLine={false}
                        width={150}
                      />
                      <Tooltip content={<ChartTooltip />} cursor={{ fill: "#f8fafc" }} />
                      <Bar dataKey="count" name="Возражений" fill="#6366f1" radius={[0, 4, 4, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                )}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Звонки по статусам</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="h-72">
                {isLoading ? (
                  <Skeleton className="h-full w-full" />
                ) : totalStatusCount === 0 ? (
                  <div className="flex h-full items-center justify-center text-sm text-muted-foreground">
                    Пока нет звонков
                  </div>
                ) : (
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={statusData}
                        dataKey="value"
                        nameKey="name"
                        innerRadius={60}
                        outerRadius={90}
                        paddingAngle={2}
                        label={({ value }) => `${Math.round((value / totalStatusCount) * 100)}%`}
                        labelLine={false}
                      >
                        {statusData.map((entry) => (
                          <Cell key={entry.name} fill={entry.color} stroke="#ffffff" strokeWidth={2} />
                        ))}
                      </Pie>
                      <Tooltip content={<ChartTooltip />} />
                      <Legend
                        verticalAlign="bottom"
                        iconType="circle"
                        formatter={(value) => <span className="text-sm text-slate-600">{value}</span>}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                )}
              </div>
            </CardContent>
          </Card>
        </div>
      </main>
    </>
  )
}
