import { Shell } from '@/components/Shell';
import { RequireAuth } from '@/components/RequireAuth';

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return <RequireAuth><Shell>{children}</Shell></RequireAuth>;
}
