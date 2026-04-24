// ============================================
// Frontend - Dashboard Principal
// Archivo: app/dashboard/page.tsx
// CON VISTA POR CATEGORÍA
// ============================================

'use client';
import Navbar from '@/components/Navbar';
import { useState, useEffect } from 'react';
import Link from 'next/link';

interface CategoryData {
  category: string;
  total_products: number;
  total_stock: number;
  items_sold_today: number;
  revenue_today: number;
}

interface TopProduct {
  id: string;
  name: string;
  category: string;
  total_sold: number;
}

interface DashboardData {
  revenue: {
    total_sales: number;
    total_revenue: number;
    avg_sale: number;
    total_discounts: number;
  };
  categories: CategoryData[];
  topProductsByCategory: Record<string, TopProduct[]>;
}

export default function Dashboard() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL}/api/dashboard/daily`,
        {
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json',
          },
        }
      );

      if (!response.ok) throw new Error('Error al obtener datos');

      const dashboardData = await response.json();
      setData(dashboardData);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error desconocido');
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500 mx-auto mb-4"></div>
          <p className="text-gray-600">Cargando dashboard...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-red-50 p-4">
        <div className="max-w-md mx-auto mt-20 bg-white rounded-lg shadow p-6">
          <p className="text-red-600 font-semibold">Error: {error}</p>
          <button
            onClick={fetchDashboardData}
            className="mt-4 bg-blue-500 text-white px-4 py-2 rounded hover:bg-blue-600"
          >
            Reintentar
          </button>
        </div>
      </div>
    );
  }

  return (
    <div>
      <Navbar />
      <div className="min-h-screen bg-gray-50">
        {/* Header */}
        <div className="bg-white border-b border-gray-200 shadow-sm">
          <div className="max-w-7xl mx-auto px-4 py-6">
            <h1 className="text-3xl font-bold text-gray-900">📊 Dashboard</h1>
            <p className="text-gray-500 mt-1">Resumen del día</p>
          </div>
        </div>

        <div className="max-w-7xl mx-auto px-4 py-8">
          {/* Tarjetas de Resumen General */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
            {/* Total de Ventas */}
            <div className="bg-white rounded-lg shadow p-6 border-l-4 border-blue-500">
              <div className="text-sm text-gray-600 font-medium">Total de Ventas</div>
              <div className="text-3xl font-bold text-blue-600 mt-2">
                {data?.revenue.total_sales || 0}
              </div>
              <div className="text-xs text-gray-500 mt-2">Hoy</div>
            </div>

            {/* Ingresos */}
            <div className="bg-white rounded-lg shadow p-6 border-l-4 border-green-500">
              <div className="text-sm text-gray-600 font-medium">Ingresos</div>
              <div className="text-3xl font-bold text-green-600 mt-2">
                ${(Number(data?.revenue.total_revenue) || 0).toFixed(2)}
              </div>
              <div className="text-xs text-gray-500 mt-2">Hoy</div>
            </div>

            {/* Promedio por Venta */}
            <div className="bg-white rounded-lg shadow p-6 border-l-4 border-yellow-500">
              <div className="text-sm text-gray-600 font-medium">Promedio/Venta</div>
              <div className="text-3xl font-bold text-yellow-600 mt-2">
                ${(Number(data?.revenue.avg_sale) || 0).toFixed(2)}
              </div>
              <div className="text-xs text-gray-500 mt-2">Hoy</div>
            </div>

            {/* Descuentos Aplicados */}
            <div className="bg-white rounded-lg shadow p-6 border-l-4 border-red-500">
              <div className="text-sm text-gray-600 font-medium">Descuentos</div>
              <div className="text-3xl font-bold text-red-600 mt-2">
                ${(Number(data?.revenue.total_discounts) || 0).toFixed(2)}
              </div>
              <div className="text-xs text-gray-500 mt-2">Hoy</div>
            </div>
          </div>

          {/* Cards por Categoría */}
          <div className="mb-8">
            <h2 className="text-2xl font-bold text-gray-900 mb-6">📦 Inventario por Categoría</h2>
            
            {data?.categories && data.categories.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {data.categories.map((category) => (
                  <div key={category.category} className="bg-white rounded-lg shadow-md overflow-hidden hover:shadow-lg transition">
                    {/* Header del Card */}
                    <div className="bg-gradient-to-r from-blue-500 to-blue-600 text-white p-4">
                      <h3 className="text-lg font-bold">{category.category || 'Sin Categoría'}</h3>
                    </div>

                    {/* Contenido */}
                    <div className="p-6 space-y-4">
                      {/* Stock Total */}
                      <div className="border-b border-gray-200 pb-4">
                        <div className="text-sm text-gray-600 mb-1">Stock Total</div>
                        <div className="text-3xl font-bold text-blue-600">
                          {Number(category.total_stock) || 0}
                          <span className="text-sm text-gray-500 ml-2">unidades</span>
                        </div>
                      </div>

                      {/* Productos */}
                      <div className="border-b border-gray-200 pb-4">
                        <div className="text-sm text-gray-600 mb-1">Productos</div>
                        <div className="text-2xl font-bold text-gray-900">
                          {Number(category.total_products) || 0}
                        </div>
                      </div>

                      {/* Ventas Hoy */}
                      <div className="border-b border-gray-200 pb-4">
                        <div className="text-sm text-gray-600 mb-1">Vendidas Hoy</div>
                        <div className="text-2xl font-bold text-green-600">
                          {Number(category.items_sold_today) || 0}
                          <span className="text-sm text-gray-500 ml-2">unidades</span>
                        </div>
                      </div>

                      {/* Ingresos Hoy */}
                      <div className="pb-4">
                        <div className="text-sm text-gray-600 mb-1">Ingresos Hoy</div>
                        <div className="text-2xl font-bold text-green-600">
                          ${(Number(category.revenue_today) || 0).toFixed(2)}
                        </div>
                      </div>

                      {/* Productos Más Vendidos */}
                      {data.topProductsByCategory[category.category] &&
                        data.topProductsByCategory[category.category].length > 0 && (
                          <div className="border-t border-gray-200 pt-4">
                            <div className="text-sm text-gray-600 mb-3 font-semibold">
                              Top Productos
                            </div>
                            <div className="space-y-2">
                              {data.topProductsByCategory[category.category].map((product, idx) => (
                                <div key={product.id} className="flex justify-between text-sm">
                                  <span className="text-gray-700">
                                    {idx + 1}. {product.name}
                                  </span>
                                  <span className="font-semibold text-blue-600">
                                    {product.total_sold}
                                  </span>
                                </div>
                              ))}
                            </div>
                          </div>
                        )}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="bg-white rounded-lg shadow p-12 text-center">
                <p className="text-gray-600">No hay categorías con productos</p>
              </div>
            )}
          </div>

          {/* Acciones Rápidas */}
          <div className="mt-8 bg-white rounded-lg shadow p-6">
            <h2 className="text-xl font-semibold text-gray-900 mb-4">Acciones Rápidas</h2>

            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <Link
                href="/inventory"
                className="p-4 border border-gray-200 rounded-lg hover:bg-gray-50 text-center transition"
              >
                <div className="text-2xl mb-2">📦</div>
                <div className="text-sm font-medium text-gray-900">Ver Inventario</div>
              </Link>

              <Link
                href="/sales"
                className="p-4 border border-gray-200 rounded-lg hover:bg-gray-50 text-center transition"
              >
                <div className="text-2xl mb-2">💰</div>
                <div className="text-sm font-medium text-gray-900">Nueva Venta</div>
              </Link>

              <Link
                href="/reports"
                className="p-4 border border-gray-200 rounded-lg hover:bg-gray-50 text-center transition"
              >
                <div className="text-2xl mb-2">📊</div>
                <div className="text-sm font-medium text-gray-900">Reportes</div>
              </Link>

              <button
                onClick={fetchDashboardData}
                className="p-4 border border-gray-200 rounded-lg hover:bg-gray-50 text-center transition"
              >
                <div className="text-2xl mb-2">🔄</div>
                <div className="text-sm font-medium text-gray-900">Actualizar</div>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
