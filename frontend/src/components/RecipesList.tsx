import { useEffect, useRef } from 'react';
import type { Recipe } from '../types/Types.tsx';
import { RecipeListItem } from '../components/RecipeListItem.tsx';
import { RecipeLikeButton } from './RecipeLikeButton.tsx';
import '../styles/RecipesList.css';

interface RecipesListProps {
    recipes: Recipe[];
    noRecipesMessage: string;
    hasMore: boolean;
    showLikeButton: boolean;
    needMore: (from: number) => void;
    onRecipeClick: (arg0: Recipe) => void;
}

export function RecipesList({ recipes, hasMore, 
  noRecipesMessage, showLikeButton, 
  needMore, onRecipeClick }: RecipesListProps) {
  const loadMore = useRef(null);

  useEffect(() => {
    const loadBlock = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting) {
          needMore(recipes.length);
        }
      }
    );

    const currentLoadBlock = loadMore.current;
    if (currentLoadBlock) {
      loadBlock.observe(currentLoadBlock);
    }

    return () => {
      if (currentLoadBlock) {
        loadBlock.unobserve(currentLoadBlock);
      }
    };
  }, [needMore]);

  return (
    <div className="recipe-list">
        {recipes.length === 0 ? (
          <p>{noRecipesMessage}</p>
        ) : (recipes.map((recipe) => (
            <div key={recipe.id}
                className="list-recipe-container">
                <label className="list-recipe-radio">
                  <RecipeListItem recipe={recipe} 
                     onClick={(recipe: Recipe) => onRecipeClick(recipe)}/>
                    {!showLikeButton && (
                      <input type="radio" 
                        name="recipes-list-items" />
                    )}
                </label>
                {showLikeButton && (
                  <RecipeLikeButton recipeData={recipe}
                    origin="/recipes" />
                )}
            </div>
        )))}
        {hasMore && (<div ref={loadMore} className="spinner"/>)}
    </div>
  );
}