import { AdminNav } from '@/components/admin-nav';
import { AdminSidebar } from '@/components/admin-sidebar';
import { HelpVisibleProvider } from './_components/help-visible-provider';

// 認証なしデモ: ログインガードは持たない（誰でも閲覧可・DEMO-DESIGN.md）
export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <HelpVisibleProvider>
      <div className="admin-scope min-h-screen bg-[#f5f5f5]">
        <AdminNav />
        <div className="flex items-start gap-6 px-6 py-6 pt-16 min-h-screen">
          <AdminSidebar />
          <main className="min-w-0 flex-1">
            {children}
          </main>
        </div>
      </div>
    </HelpVisibleProvider>
  );
}
