import React, { createContext, useContext, useState, useEffect, useMemo } from 'react';
import toast from 'react-hot-toast';
import {
  getInventory,
  addNewInventoryItem,
  updateExistingInventoryItem,
  updateInventoryItemStatus,
  updateInventoryMadeOn,
  setInventoryHidden,
  logUsageAndUpdateInventory,
} from '../firebase';
import { useData } from './DataContext'; // to get plans and recipes for reserved calculation

const InventoryContext = createContext();
export const useInventory = () => useContext(InventoryContext);

const toTitleCase = (str) => {
  if (!str) return '';
  return str.toLowerCase().split(' ').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' ');
};

export const InventoryProvider = ({ children }) => {
  const { plans, recipes } = useData(); // from the main DataContext
  const [fullInventory, setFullInventory] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchInventory() {
      setLoading(true);
      try {
        const inv = await getInventory();
        setFullInventory(inv || []);
      } catch (error) {
        console.error('Failed to fetch inventory:', error);
        toast.error('Could not load inventory data.');
      } finally {
        setLoading(false);
      }
    }
    fetchInventory();
  }, []);

  const inventory = useMemo(
    () => (fullInventory || []).filter(item => (item.cubesLeft ?? 0) > 0),
    [fullInventory]
  );

  const inventoryWithReserved = useMemo(() => {
    // This calculation now depends on plans/recipes from the main context
    // This shows a dependency, which is okay, but highlights the interconnectedness
    const reservedMap = fullInventory.reduce((acc, item) => ({ ...acc, [item.id]: 0 }), {});
    for (const plan of plans || []) {
      if (plan.isRecipe) {
        const recipeDetails = (recipes || []).find(r => r.id === plan.itemId);
        if (recipeDetails?.ingredients) {
          for (const ingredient of recipeDetails.ingredients) {
            if (reservedMap.hasOwnProperty(ingredient.itemId)) {
              reservedMap[ingredient.itemId] += Number(ingredient.cubesRequired || 0);
            }
          }
        }
      } else {
        if (reservedMap.hasOwnProperty(plan.itemId)) {
          reservedMap[plan.itemId] += Number(plan.amount || 0);
        }
      }
    }
    return inventory.map(item => {
      const reserved = reservedMap[item.id] || 0;
      return { ...item, reserved, cubesAvailable: (item.cubesLeft ?? 0) - reserved };
    });
  }, [inventory, plans, recipes, fullInventory]);

  const handleAddFood = async (newItemData) => {
    const name = toTitleCase(String(newItemData?.name || '').trim());
    if (!name) return;

    const toastId = toast.loading('Adding to inventory...');
    try {
      await addNewInventoryItem({
        name,
        cubesLeft: Number(newItemData?.cubesLeft || 0),
        status: newItemData?.status || 'Frozen',
        madeOn: newItemData?.madeOn,
      });
      const fresh = await getInventory();
      setFullInventory(fresh || []);
      toast.success(`"${name}" added!`, { id: toastId });
    } catch (err) {
      toast.error('Failed to add item.', { id: toastId });
    }
  };

  // Other inventory handlers... (handleLogUsage, etc.)
  // For brevity, I'll just add handleLogUsage as an example
  const handleLogUsage = async (item, amountUsed, isTrash) => {
    const newCubesLeft = Math.max(0, Number(item.cubesLeft || 0) - Number(amountUsed || 0));
    const toastId = toast.loading('Saving usage...');
    try {
      const newHistoryEntry = await logUsageAndUpdateInventory(item, newCubesLeft, amountUsed, isTrash);
      setFullInventory(prev => prev.map(i => (i.id === item.id ? { ...i, cubesLeft: newCubesLeft } : i)));
      // Note: This creates a dependency on a HistoryContext if we want to update history state
      toast.success('Usage logged!', { id: toastId });
      return newHistoryEntry;
    } catch (err) {
      toast.error('Failed to save usage.', { id: toastId });
      throw err;
    }
  };

  const value = {
    inventory: inventoryWithReserved,
    fullInventory,
    loading,
    setFullInventory, // still needed by some old logic
    handleAddFood,
    handleLogUsage,
    // ... other inventory handlers
  };

  return (
    <InventoryContext.Provider value={value}>
      {children}
    </InventoryContext.Provider>
  );
};
