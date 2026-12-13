import { useState } from 'react';
import type { Recipe } from '../types/Types.tsx';
import { Navigation } from '../components/Navigation.tsx';
import './RecipesScreen.css';
import './SearchScreen.css';
import { FavoriteRecipesList } from '../components/FavoriteRecipesList';
import { RecipeDetails } from '../components/RecipeDetails.tsx';

export default function RecipesScreen() {
  const [openedRecipe, setOpenedRecipe] = useState<Recipe | null>(null);

  return (
    <div className="container">
      {/* Заголовок по центру */}
      <header className="header">
        <h1 className="header-title">Избранные рецепты</h1>
      </header>
      {openedRecipe !== null && (
        <RecipeDetails 
            recipe={openedRecipe} 
            onClose={() => setOpenedRecipe(null)} />
      )}
      <main className="recipe-list">
          <FavoriteRecipesList 
            showLikeButton={true}
            onRecipeClick={(recipe: Recipe) => setOpenedRecipe(recipe)}/>
      </main>
      <Navigation />
    </div>
  );
}