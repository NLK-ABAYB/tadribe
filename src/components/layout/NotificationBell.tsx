import { Link } from 'react-router-dom'
import { Bell } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { useAlerts } from '@/features/alerts/use-alerts'

/** Shows what needs attention now; an entry goes away once it is dealt with. */
export function NotificationBell() {
  const { data, isError } = useAlerts()
  const alerts = data ?? []

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          className="relative"
          aria-label={alerts.length ? `Notifications : ${alerts.length} à traiter` : 'Notifications'}
        >
          <Bell className="h-5 w-5" />
          {alerts.length > 0 && (
            <span className="absolute right-0.5 top-0.5 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-apricot px-1 text-[11px] font-semibold text-apricot-ink">
              {alerts.length}
            </span>
          )}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-80 max-w-[calc(100vw-2rem)]">
        <DropdownMenuLabel>À traiter</DropdownMenuLabel>
        <DropdownMenuSeparator />
        {alerts.length === 0 ? (
          <p className="px-2 py-3 text-sm text-muted-foreground">{isError ? 'Les alertes n’ont pas pu être lues.' : 'Rien en attente.'}</p>
        ) : (
          alerts.map((alert) => (
            <DropdownMenuItem key={alert.label} asChild>
              <Link to={alert.href} className="whitespace-normal">{alert.label}</Link>
            </DropdownMenuItem>
          ))
        )}
        <DropdownMenuSeparator />
        <DropdownMenuItem asChild>
          <Link to="/dashboard/alertes" className="text-muted-foreground">
            Régler mes alertes
          </Link>
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
