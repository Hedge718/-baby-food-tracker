import React, { useState } from 'react';
import { useData } from '../context/DataContext';
import RecipeForm from '../components/RecipeForm';
import RecipeList from '../components/RecipeList';
import { Inbox, Star } from 'lucide-react';
import PageHeader from "../components/PageHeader";

const EmptyState = ({ message, details }) => (
    <div className="text-center p-8 col-span-full">
        <Inbox size={40} className="mx-auto text-slate-400" />
        <h3 className="mt-4 text-lg font-semibold">{message}</h3>
        <p className="mt-1 text-sm text-[var(--text-secondary-light)] dark:text-[var(--text-secondary-dark)]">{details}</p>
    </div>
);

export default function RecipesPage() {
    const {
        recipes,
        loading,
        handleAddRecipe,
        handleDeleteRecipe,
        handleCookRecipe,
        inventory,
        fullInventory,
        handleToggleFavoriteRecipe, // Assume this will be added to DataContext
    } = useData();
    
    const [showFavorites, setShowFavorites] = useState(false);

    const filteredRecipes = showFavorites
        ? recipes.filter(r => r.isFavorite)
        : recipes;

    return (
        <div className="space-y-10">
            <PageHeader
                title="Recipes"
                subtitle="Create and reuse baby-friendly recipes built from your inventory."
                right={
                    <button
                        onClick={() => setShowFavorites(prev => !prev)}
                        className={`btn ${showFavorites ? 'btn-primary' : 'btn-outline'}`}
                    >
                        <Star size={16} fill={showFavorites ? 'currentColor' : 'none'} />
                        {showFavorites ? 'Show All' : 'Show Favorites'}
                    </button>
                }
            />
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-start">
                <div className="lg:col-span-1">
                    <RecipeForm onAddRecipe={handleAddRecipe} />
                </div>
                <div className="lg:col-span-2">
                    {loading ? (
                        <div className="card text-center">Loading recipes...</div>
                    ) : filteredRecipes.length > 0 ? (
                        <RecipeList 
                            recipes={filteredRecipes}
                            inventory={inventory}
                            fullInventory={fullInventory}
                            onDeleteRecipe={handleDeleteRecipe}
                            onCookRecipe={handleCookRecipe}
                            onToggleFavorite={handleToggleFavoriteRecipe}
                        />
                    ) : (
                        <div className="card">
                            <EmptyState
                                message={showFavorites ? "No favorite recipes" : "No recipes yet!"}
                                details={showFavorites ? "Mark some recipes as favorites to see them here." : "Create your first recipe to see it here."}
                            />
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}