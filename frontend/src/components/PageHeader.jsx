import { Link } from "react-router-dom"
import { ChevronRight } from "lucide-react"
import { cn } from "@/lib/utils"

export default function PageHeader({ items, actions }) {
  return (
    <header className="flex items-center justify-between border-b px-8 py-5">
      <nav className="flex items-center gap-1.5 text-sm">
        {items.map((item, index) => {
          const isLast = index === items.length - 1

          return (
            <span key={index} className="flex items-center gap-1.5">
              {index > 0 && <ChevronRight className="size-3.5 text-slate-400" />}
              {item.to && !isLast ? (
                <Link
                  to={item.to}
                  className="text-slate-500 transition-colors hover:text-slate-800"
                >
                  {item.label}
                </Link>
              ) : (
                <span
                  className={cn(
                    isLast ? "font-medium text-slate-800" : "text-slate-500"
                  )}
                >
                  {item.label}
                </span>
              )}
            </span>
          )
        })}
      </nav>

      {actions && <div className="flex items-center gap-3">{actions}</div>}
    </header>
  )
}
