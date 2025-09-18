import React, { createContext, useContext, useState, useEffect, useMemo } from 'react';
import toast from 'react-hot-toast';
import {
  // fetchers
  getHistory,
  getRecipes,
  getMealPlans,
  getShoppingList,
  // shopping list
  addItemToShoppingList,
  removeItemFromShoppingList,
  // inventory ops
  addNewInventoryItem,
  updateExistingInventoryItem,
  updateInventoryItemStatus,
  updateInventoryMadeOn,
  setInventoryHidden,
  logUsageAndUpdateInventory,
  // history
  deleteHistoryItem,
  // recipes
  addRecipe,
  deleteRecipe,
  cookRecipeInDb,
  toggleRecipeFavorite,
  // planner
  addMealPlan,
  deleteMealPlan,
} from '../firebase';
import { InventoryProvider } from './InventoryContext';

const DataContext = createContext();
export const useData = () => useContext(DataContext);

// Keep your title-case helper
const toTitleCase = (str) => {
  if (!str) return '';
  return str
    .toLowerCase()
    .split(' ')
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(' ');
};

export const DataProvider = ({ children }) => {
  const [history, setHistory] = useState([]);
  const [recipes, setRecipes] = useState([]);
  const [plans, setPlans] = useState([]);
  const [shoppingList, setShoppingList] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchAllData = async () => {
    setLoading(true);
    try {
      const [hist, rec, pl, shop] = await Promise.all([
        getHistory(),
        getRecipes(),
        getMealPlans(),
        getShoppingList(),
      ]);
      setHistory(hist || []);
      setRecipes(rec || []);
      setPlans(pl || []);
      setShoppingList(shop || []);
    } catch (error) {
      console.error('Failed to fetch initial data:', error);
      toast.error('Could not load app data. Please check your connection.');
    } finally {
      setLoading(false);
    }
  };

  // Initial load
  useEffect(() => {
    fetchAllData();
  }, []);

  const refetch = async () => {
    await fetchAllData();
    toast.success('Data refreshed!');
  };

  // ---------- Shopping List ----------
  const handleAddToShoppingList = async (itemName, showToast = true) => {
    const normalized = toTitleCase(String(itemName || '').trim());
    if (!normalized) return;

    if ((shoppingList || []).some((it) => String(it.name || '').toLowerCase() === normalized.toLowerCase())) {
      if (showToast) toast.error(`"${normalized}" is already on the list.`);
      return;
    }

    const toastId = showToast ? toast.loading(`Adding "${normalized}"...`) : null;
    try {
      const newItem = await addItemToShoppingList(normalized);
      setShoppingList((prev) => [...prev, newItem]);
      if (showToast) toast.success(`"${normalized}" added!`, { id: toastId });
    } catch (err) {
      if (showToast) toast.error('Failed to add item.', { id: toastId });
    }
  };

  const handleRemoveShoppingListItem = async (itemId) => {
    const original = [...shoppingList];
    setShoppingList((prev) => prev.filter((i) => i.id !== itemId));
    try {
      await removeItemFromShoppingList(itemId);
      toast.success('Item removed from shopping list.');
    } catch (err) {
      toast.error('Failed to remove item.');
      setShoppingList(original);
    }
  };

  // ---------- History ----------
  const handleDeleteHistoryItem = async (historyId) => {
    const original = [...history];
    setHistory((prev) => prev.filter((h) => h.id !== historyId));
    try {
      await deleteHistoryItem(historyId);
      toast.success('History item deleted.');
    } catch (err) {
      toast.error('Failed to delete item.');
      setHistory(original);
    }
  };

  // ---------- Recipes ----------
  const handleAddRecipe = async (recipeData) => {
    const toastId = toast.loading('Saving recipe...');
    try {
      const newRecipe = await addRecipe(recipeData);
      setRecipes((prev) => [newRecipe, ...prev]);
      toast.success('Recipe saved!', { id: toastId });
    } catch (err) {
      console.error('Failed to save recipe:', err);
      toast.error('Failed to save recipe.', { id: toastId });
    }
  };

  const handleDeleteRecipe = async (recipeId) => {
    const original = [...recipes];
    setRecipes((prev) => prev.filter((r) => r.id !== recipeId));
    try {
      await deleteRecipe(recipeId);
      toast.success('Recipe deleted.');
    } catch (err) {
      toast.error('Failed to delete recipe.');
      setRecipes(original);
    }
  };

  const handleToggleFavoriteRecipe = async (recipeId) => {
    const original = [...recipes];
    setRecipes(prev => prev.map(r =>
      r.id === recipeId ? { ...r, isFavorite: !r.isFavorite } : r
    ));
    try {
      const recipe = original.find(r => r.id === recipeId);
      await toggleRecipeFavorite(recipeId, !recipe.isFavorite);
    } catch (err) {
      toast.error('Failed to update favorite status.');
      setRecipes(original);
    }
  };

  const handleCookRecipe = async (recipe) => {
    const toastId = toast.loading(`Cooking ${recipe?.name || 'recipe'}...`);
    try {
      const { newHistoryEntry, updatedInventoryItems } = await cookRecipeInDb(recipe, fullInventory);

      let temp = [...fullInventory];
      for (const u of updatedInventoryItems || []) {
        temp = temp.map((inv) => (inv.id === u.id ? { ...inv, cubesLeft: u.newCubesLeft } : inv));
      }
      setFullInventory(temp);
      setHistory((prev) => [newHistoryEntry, ...prev]);

      toast.success(`${recipe.name} cooked and logged!`, { id: toastId });
    } catch (err) {
      console.error('Failed to cook recipe:', err);
      toast.error(`Failed to cook ${recipe?.name || 'recipe'}.`, { id: toastId });
    }
  };

  // ---------- Planner ----------
  const handleAddPlan = async (planData) => {
    const toastId = toast.loading('Saving plan...');
    try {
      const newPlan = await addMealPlan(planData);
      setPlans((prev) => [...prev, newPlan]);
      toast.success('Meal plan saved!', { id: toastId });
    } catch (err) {
      toast.error('Failed to save plan.', { id: toastId });
    }
  };

  const handleDeletePlan = async (planId) => {
    const original = [...plans];
    setPlans((prev) => prev.filter((p) => p.id !== planId));
    try {
      await deleteMealPlan(planId);
      toast.success('Plan removed.');
    } catch (err) {
      toast.error('Failed to remove plan.');
      setPlans(original);
    }
  };

  const value = {
    // data
    history,
    recipes,
    plans,
    shoppingList,
    loading,
    refetch,

    // exposed setters (you had these)
    setHistory,

    // shopping list
    handleAddToShoppingList,
    handleRemoveItem: handleRemoveShoppingListItem,

    // history
    handleDeleteHistoryItem,

    // recipes
    handleAddRecipe,
    handleDeleteRecipe,
    handleCookRecipe,
    handleToggleFavoriteRecipe,

    // planner
    handleAddPlan,
    handleDeletePlan,
  };

  return (
    <DataContext.Provider value={value}>
      <InventoryProvider>{!loading && children}</InventoryProvider>
    </DataContext.Provider>
  );
};
