import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import type { Recipe } from '../types/Types.tsx';
import '../screens/RecipesScreen.css';
import '../screens/SearchScreen.css';
import { RecipesList } from '../components/RecipesList.tsx';

interface FavRecipesListProps {
    showLikeButton: boolean;
    onRecipeClick: (recipe: Recipe) => void;
};

export function FavoriteRecipesList({ 
    showLikeButton, onRecipeClick }: FavRecipesListProps) {
    const navigate = useNavigate();
    const [recipes, setRecipes] = useState<Recipe[]>([]);
    const [hasMore, setHasMore] = useState(true);

    const fetchRecipes = async (offset: number) => {
        return fetch(`/backend/favorites?from=${offset}`)
        .then((response) => {
          return response.json();
        })
        .catch((error) => {
          console.error('Ошибка загрузки рецептов:', error);
        });
    };

    const loadData = async (offset: number) => {
        try {
            const data = await fetchRecipes(offset);
            if (data.state_flag === 0) {
              alert("Ошибка сервера");
              return;
            }
            if (data.access_flag === 0) {
              requestLogin();
              return;
            }
            const newRecipes: Recipe[] = data.recipes;
            setHasMore(newRecipes.length === 5);
            setRecipes((oldRecipes) => [...oldRecipes, ...newRecipes]);
        } catch (error) {
            console.error('Ошибка загрузки рецептов: ', error);
        }
    };

    const requestLogin = () => {
      navigate("/login?redirect=/favorites");
    };
      
    useEffect(() => {
      if (document.cookie.match("(^|;)\\s*token\\s*=\\s*([^;]+)") === null) {
          requestLogin();
          return;
      }
    });

  return (
        <div>
            <RecipesList 
                recipes={recipes}
                hasMore={hasMore}
                showLikeButton={showLikeButton}
                noRecipesMessage="Нет рецептов в избранном"
                needMore={loadData}
                onRecipeClick={onRecipeClick}/>
            {recipes.length === 0 && !hasMore && (
                <button onClick={() => navigate("/recipes")}>Перейти к рецептам</button>
            )}
        </div>
  );
}