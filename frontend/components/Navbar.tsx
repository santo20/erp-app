// ============================================
// Componente - Navbar (Menú de Navegación)
// Archivo: frontend/components/Navbar.tsx
// ============================================

'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';

export default function Navbar() {
  const router = useRouter();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    router.push('/');
  };

  return (
    <nav className="bg-blue-600 text-white shadow-lg">
      <div className="max-w-7xl mx-auto px-4">
        <div className="flex justify-between items-center h-16">
          {/* Logo */}
          <Link href="/dashboard" className="font-bold text-xl flex items-center gap-2">
            📦 ERP
          </Link>

          {/* Links Desktop */}
          <div className="hidden md:flex gap-6 items-center">
            <Link
              href="/dashboard"
              className="hover:bg-blue-700 px-3 py-2 rounded transition"
            >
              📊 Dashboard
            </Link>

            <Link
              href="/inventory"
              className="hover:bg-blue-700 px-3 py-2 rounded transition"
            >
              📦 Inventario
            </Link>

            <Link
              href="/sales"
              className="hover:bg-blue-700 px-3 py-2 rounded transition"
            >
              💰 Ventas
            </Link>

            <Link
              href="/reports"
              className="hover:bg-blue-700 px-3 py-2 rounded transition"
            >
              📊 Reportes
            </Link>

            <Link
              href="/import"
              className="hover:bg-blue-700 px-3 py-2 rounded transition"
            >
              📥 Importar
            </Link>

            {/* Logout */}
            <button
              onClick={handleLogout}
              className="bg-red-500 hover:bg-red-600 px-4 py-2 rounded transition"
            >
              🚪 Salir
            </button>
          </div>

          {/* Botón Menu Mobile */}
          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="md:hidden text-white"
          >
            ☰
          </button>
        </div>

        {/* Links Mobile */}
        {mobileMenuOpen && (
          <div className="md:hidden pb-4 space-y-2">
            <Link
              href="/dashboard"
              className="block hover:bg-blue-700 px-3 py-2 rounded transition"
            >
              📊 Dashboard
            </Link>

            <Link
              href="/inventory"
              className="block hover:bg-blue-700 px-3 py-2 rounded transition"
            >
              📦 Inventario
            </Link>

            <Link
              href="/sales"
              className="block hover:bg-blue-700 px-3 py-2 rounded transition"
            >
              💰 Ventas
            </Link>

            <Link
              href="/reports"
              className="block hover:bg-blue-700 px-3 py-2 rounded transition"
            >
              📊 Reportes
            </Link>

            <Link
              href="/import"
              className="block hover:bg-blue-700 px-3 py-2 rounded transition"
            >
              📥 Importar
            </Link>

            <button
              onClick={handleLogout}
              className="block w-full text-left bg-red-500 hover:bg-red-600 px-3 py-2 rounded transition"
            >
              🚪 Salir
            </button>
          </div>
        )}
      </div>
    </nav>
  );
}
