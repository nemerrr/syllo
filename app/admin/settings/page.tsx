export default function AdminSettingsPage() {
  return (
    <div>
      <h1 className="text-2xl font-bold text-zinc-100 mb-6">Admin Settings</h1>
      <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-6">
        <div className="space-y-4">
          <div>
            <div className="text-sm font-medium text-zinc-300 mb-1">Platform Version</div>
            <div className="text-xs text-zinc-500">Acadex v1.0.0</div>
          </div>
          <div className="border-t border-zinc-800 pt-4">
            <div className="text-sm font-medium text-zinc-300 mb-1">Admin Access</div>
            <div className="text-xs text-zinc-500">
              Admin emails are configured in <code className="text-indigo-400">lib/admin.ts</code>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
