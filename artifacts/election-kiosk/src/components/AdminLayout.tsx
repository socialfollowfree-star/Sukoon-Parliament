import React from 'react';
import { Link, useLocation } from 'wouter';
import { ShieldCheck, LayoutDashboard, Archive, LogOut } from 'lucide-react';
import { Button } from './ui/button';

export function AdminLayout({ children }: { children: React.ReactNode }) {
  const [location, setLocation] = useLocation();

  React.useEffect(() => {
    const token = localStorage.getItem('adminToken');
    if (!token && location !== '/admin') {
      setLocation('/admin');
    }
  }, [location, setLocation]);

  const logout = () => {
    localStorage.removeItem('adminToken');
    setLocation('/admin');
  };

  const navItems = [
    { name: 'Dashboard', path: '/admin/dashboard', icon: LayoutDashboard },
    { name: 'Elections', path: '/admin/elections', icon: Archive },
  ];

  return (
    <div className="min-h-screen bg-muted/30 flex">
      {/* Sidebar */}
      <aside className="w-64 bg-card border-r flex flex-col fixed inset-y-0 left-0">
        <div className="p-6 border-b flex items-center gap-3 text-primary">
          <ShieldCheck className="w-8 h-8" />
          <h1 className="font-serif text-xl font-bold">Admin Console</h1>
        </div>
        <nav className="flex-1 p-4 space-y-2">
          {navItems.map(item => {
            const isActive = location.startsWith(item.path);
            return (
              <Link key={item.path} href={item.path} className={`flex items-center gap-3 px-4 py-3 rounded-lg transition-colors font-medium ${isActive ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:bg-muted hover:text-foreground'}`}>
                <item.icon className="w-5 h-5" />
                {item.name}
              </Link>
            );
          })}
        </nav>
        <div className="p-4 border-t space-y-2">
          <Link href="/" className="flex items-center gap-3 px-4 py-3 rounded-lg text-muted-foreground hover:bg-muted font-medium transition-colors">
            <span className="w-5 h-5 flex items-center justify-center">→</span>
            Back to Kiosk
          </Link>
          <Button variant="ghost" className="w-full justify-start gap-3 text-muted-foreground hover:text-destructive px-4 py-3 h-auto rounded-lg" onClick={logout}>
            <LogOut className="w-5 h-5" />
            Sign Out
          </Button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 ml-64 p-8">
        <div className="max-w-5xl mx-auto">
          {children}
        </div>
      </main>
    </div>
  );
}
