import { Link } from "react-router-dom"
import { cn } from "@/lib/utils"

export default function Logo({ className }) {
  return (
    <Link to="/" className="inline-flex cursor-pointer items-center transition-opacity hover:opacity-80">
      <img src="/logo.png" alt="ScribeAI" className={cn("h-12 w-auto", className)} />
    </Link>
  )
}
