import { ConfigCard } from "./ConfigCard"
import { SensorCard } from "./SensorCard"
import { ControlCard } from "./ControlCard"
import { ChartCard } from "./ChartCard"
import { ActivityLogCard } from "./ActivityLogCard"
import { useTheme } from "./theme-provider"
import { Sun, Moon } from "lucide-react"
import { Button } from "./ui/button"
import { useAuth } from "../lib/auth"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "./ui/dropdown-menu"
import { Avatar, AvatarFallback } from "./ui/avatar"
import { useMqtt } from "../lib/mqtt"

export function Dashboard() {
  const { theme, setTheme } = useTheme()
  const { user, signOut } = useAuth()
  const { status } = useMqtt()

  const userInitials = user?.email?.substring(0, 2).toUpperCase() || "US"

  return (
    <div className="min-h-screen bg-background text-foreground transition-colors duration-300">
      {/* Header */}
      <header className="sticky top-0 z-50 w-full border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
        <div className="container mx-auto flex h-16 items-center justify-between px-4">
          <div className="flex items-center gap-2">
            <div className="rounded-lg text-white">
              <img src="/logo.png" alt="Logo" className="h-8 w-8" />
            </div>
            <h1 className="text-2xl font-bold tracking-tight">
              AquaSmart <span className="text-blue-600">ESP32</span>
            </h1>
          </div>

          <div className="flex items-center gap-4">
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
            >
              {theme === "dark" ? (
                <Sun className="h-5 w-5" />
              ) : (
                <Moon className="h-5 w-5" />
              )}
            </Button>

            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  variant="ghost"
                  className="relative h-10 w-10 rounded-full"
                >
                  <Avatar className="h-10 w-10">
                    <AvatarFallback className="bg-blue-600 font-bold text-white">
                      {userInitials}
                    </AvatarFallback>
                  </Avatar>
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent className="w-56" align="end" forceMount>
                <DropdownMenuLabel className="font-normal">
                  <div className="flex flex-col space-y-1">
                    <p className="text-sm leading-none font-medium">Account</p>
                    <p className="text-xs leading-none text-muted-foreground">
                      {user?.email}
                    </p>
                  </div>
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={() => signOut()}>
                  Log out
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="container mx-auto space-y-8 p-4 md:p-8">
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          <ConfigCard />
          <SensorCard />
          <ControlCard />
        </div>

        <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
          <ChartCard />
        </div>

        <div className="grid grid-cols-1 gap-6">
          <ActivityLogCard />
        </div>
      </main>

      {/* Footer */}
      <footer className="border-t py-6 md:py-0">
        <div className="container mx-auto flex flex-col items-center justify-between gap-4 px-4 text-center md:h-24 md:flex-row md:text-left">
          <p className="text-sm text-muted-foreground">
            Built for Smart Home Automation • ESP32 + DHT22 + MQTT
          </p>
          <div className="flex items-center gap-6 text-sm font-medium">
            <span className="flex items-center gap-2">
              <div className={`h-2 w-2 rounded-full ${status.mqtt === 'connected' ? 'bg-green-500 animate-pulse' : 'bg-red-500'}`} />
              MQTT {status.mqtt === 'connected' ? 'Connected' : 'Disconnected'}
            </span>
            <span className="flex items-center gap-2">
              <div className={`h-2 w-2 rounded-full ${status.wifi === 'connected' ? 'bg-green-500 animate-pulse' : 'bg-red-500'}`} />
              ESP32 {status.wifi === 'connected' ? 'Connected' : 'Disconnected'}
            </span>
          </div>
        </div>
      </footer>
    </div>
  )
}
