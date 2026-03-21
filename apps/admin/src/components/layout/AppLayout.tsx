import Sidebar from '@/components/layout/Sidebar'

export default function AppLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <div className="flex h-screen bg-zinc-950">
      <Sidebar />
      <main className="flex-1 overflow-y-auto bg-zinc-950/50">
        <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 h-full">
          {children}
        </div>
      </main>
    </div>
  )
}
