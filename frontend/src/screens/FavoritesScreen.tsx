import { useState, useEffect } from 'react';
import { useOutletContext } from 'react-router-dom';
import type { LayoutContextType } from '../layouts/Layout';
import type { Recipe } from '../types/Types.tsx';
import '../styles/RecipesScreen.css';
import { FavoriteRecipesList } from '../components/FavoriteRecipesList';
import { RecipeDetails } from '../components/RecipeDetails.tsx';

export default function RecipesScreen() {
  const [openedRecipe, setOpenedRecipe] = useState<Recipe | null>(null);

  const { setTitle } = useOutletContext<LayoutContextType>();

  useEffect(() => {
    setTitle('Избранные рецепты');
  }, [setTitle]);

  return (
    <div className="container">
      {openedRecipe !== null && (
        <RecipeDetails 
            recipe={openedRecipe} 
            onClose={() => setOpenedRecipe(null)} />
      )}
      <div className="recipe-list">
          <FavoriteRecipesList 
            showLikeButton={true}
            onRecipeClick={(recipe: Recipe) => setOpenedRecipe(recipe)}/>
      </div>
    </div>
  );
}