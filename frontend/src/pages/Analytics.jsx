import { useMemo, useState } from "react"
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
import PageHeader from "@/components/PageHeader"
import { cn } from "@/lib/utils"

const periods = [
  { value: "7", label: "7 дней" },
  { value: "30", label: "30 дней" },
  { value: "90", label: "90 дней" },
]

const kpiByPeriod = {
  7: { totalCalls: 18, avgBudget: "₸ 3 100 000", conversion: "24%", activeClients: 6 },
  30: { totalCalls: 62, avgBudget: "₸ 3 450 000", conversion: "31%", activeClients: 14 },
  90: { totalCalls: 187, avgBudget: "₸ 3 800 000", conversion: "27%", activeClients: 22 },
}

const callVolumeByPeriod = {
  7: [
    { label: "Пн", calls: 4 },
    { label: "Вт", calls: 6 },
    { label: "Ср", calls: 3 },
    { label: "Чт", calls: 7 },
    { label: "Пт", calls: 5 },
    { label: "Сб", calls: 2 },
    { label: "Вс", calls: 1 },
  ],
  30: [
    { label: "Нед 1", calls: 12 },
    { label: "Нед 2", calls: 18 },
    { label: "Нед 3", calls: 14 },
    { label: "Нед 4", calls: 18 },
  ],
  90: [
    { label: "Нед 1", calls: 9 },
    { label: "Нед 2", calls: 14 },
    { label: "Нед 3", calls: 11 },
    { label: "Нед 4", calls: 16 },
    { label: "Нед 5", calls: 13 },
    { label: "Нед 6", calls: 19 },
    { label: "Нед 7", calls: 15 },
    { label: "Нед 8", calls: 21 },
    { label: "Нед 9", calls: 17 },
    { label: "Нед 10", calls: 22 },
    { label: "Нед 11", calls: 16 },
    { label: "Нед 12", calls: 14 },
  ],
}

const objectionsByPeriod = {
  7: [
    { name: "Стоимость интеграции", count: 5 },
    { name: "Согласование с руководством", count: 4 },
    { name: "Срок внедрения", count: 3 },
    { name: "Нужно тестовое подключение", count: 2 },
    { name: "Другое", count: 1 },
  ],
  30: [
    { name: "Стоимость интеграции", count: 16 },
    { name: "Согласование с руководством", count: 12 },
    { name: "Срок внедрения", count: 9 },
    { name: "Нужно тестовое подключение", count: 6 },
    { name: "Другое", count: 4 },
  ],
  90: [
    { name: "Стоимость интеграции", count: 41 },
    { name: "Согласование с руководством", count: 33 },
    { name: "Срок внедрения", count: 24 },
    { name: "Нужно тестовое подключение", count: 17 },
    { name: "Другое", count: 11 },
  ],
}

const statusByPeriod = {
  7: [
    { name: "Обработан", value: 12, color: "#10b981" },
    { name: "В обработке", value: 4, color: "#f59e0b" },
    { name: "Ошибка", value: 2, color: "#f43f5e" },
  ],
  30: [
    { name: "Обработан", value: 44, color: "#10b981" },
    { name: "В обработке", value: 12, color: "#f59e0b" },
    { name: "Ошибка", value: 6, color: "#f43f5e" },
  ],
  90: [
    { name: "Обработан", value: 138, color: "#10b981" },
    { name: "В обработке", value: 31, color: "#f59e0b" },
    { name: "Ошибка", value: 18, color: "#f43f5e" },
  ],
}

const kpiCards = [
  { key: "totalCalls", label: "Всего звонков", icon: Phone },
  { key: "avgBudget", label: "Средний бюджет клиента", icon: Wallet },
  { key: "conversion", label: "Конверсия в сделку", icon: TrendingUp },
  { key: "activeClients", label: "Активных клиентов", icon: Users },
]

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
  const [period, setPeriod] = useState("30")

  const kpi = kpiByPeriod[period]
  const callVolume = callVolumeByPeriod[period]
  const objections = objectionsByPeriod[period]
  const statusData = statusByPeriod[period]

  const totalStatusCount = useMemo(
    () => statusData.reduce((sum, item) => sum + item.value, 0),
    [statusData]
  )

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
          {kpiCards.map(({ key, label, icon: Icon }) => (
            <Card key={key}>
              <CardContent className="flex items-start justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">{label}</p>
                  <p className="mt-1 text-2xl font-semibold">{kpi[key]}</p>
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
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={callVolume} margin={{ top: 4, right: 12, left: -12, bottom: 0 }}>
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
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Топ-5 возражений клиентов</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={objections}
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
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Звонки по статусам</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="h-72">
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
              </div>
            </CardContent>
          </Card>
        </div>
      </main>
    </>
  )
}
