import React from 'react';
import { useData } from '../context/DataContext';
import { useInventory } from '../context/InventoryContext';
import InventoryForm from '../components/InventoryForm';
import FeedingHistory from '../components/FeedingHistory';
import InventoryQuickList from "../components/InventoryQuickList.jsx";
import PageHeader from "../components/PageHeader";
import { usePullToRefresh } from '../hooks/usePullToRefresh.js';
import { RefreshCw } from 'lucide-react';


export default function DashboardPage() {
  const {
    loading,
    history,
    handleDeleteHistoryItem,
    refetch,
  } = useData();
  const { handleAddFood } = useInventory();

  const { handlers, style, indicatorStyle, isRefreshing } = usePullToRefresh(refetch || (() => {}));

  return (
    <div {...handlers} style={style} className="space-y-10 touch-pan-y">
      <div style={indicatorStyle} className="absolute top-4 left-1/2 -translate-x-1/2">
        <RefreshCw className={`transition-transform ${isRefreshing ? 'animate-spin' : ''}`} />
      </div>
      <PageHeader
  title="Dashboard"
  subtitle="Quick actions and a snapshot of recent feedings."
/>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-start">
        {/* Left column: Add Food */}
        <div className="lg:col-span-1 space-y-8">
          <InventoryForm onAddFood={handleAddFood} />
        </div>

        {/* Right column */}
        <div className="lg:col-span-2 space-y-8">
          {/* Quick Use only (fast consumption) */}
          <section>
            <h3 className="text-2xl mb-4">Quick Use</h3>
            <InventoryQuickList />
          </section>

          {/* Feeding History */}
          <section>
            <h3 className="text-2xl mb-4">Feeding History</h3>
            <FeedingHistory
              history={history}
              loading={loading}
              onDelete={handleDeleteHistoryItem}
            />
          </section>
        </div>
      </div>
    </div>
  );
}
