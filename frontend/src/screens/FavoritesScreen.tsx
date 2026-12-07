import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import type { Recipe } from '../types/Types.tsx';
import { Navigation } from '../components/Navigation.tsx';
import './RecipesScreen.css';
import './SearchScreen.css';
import RecipeListItem from '../components/RecipeListItem.tsx';

export default function RecipesScreen() {
  const navigate = useNavigate();

  const [recipes, setRecipes] = useState<Recipe[]>([]);
  const [loading, setLoading] = useState(true);

  const requestLogin = () => {
    navigate("/login?redirect=/favorites");
  };

  const fetchRecipes = async () => {
    return fetch("/backend/favorites")
        .then((response) => {
          setLoading(false);
          return response.json();
        })
        .catch((error) => {
          console.error('Ошибка загрузки рецептов:', error);
          setLoading(false);
        });
  };

  useEffect(() => {
    if (document.cookie.match("(^|;)\\s*token\\s*=\\s*([^;]+)") === null) {
        requestLogin();
        return;
    }
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const data = await fetchRecipes();
      if (data.state_flag === 1 && data.access_flag === 0) {
        requestLogin();
        return;
      }
      setRecipes(data.recipes);
    } catch (error) {
      console.error('Ошибка загрузки рецептов:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="loading-container">
        <div className="spinner"></div>
      </div>
    );
  }

  return (
    <div className="container">
      {/* Заголовок по центру */}
      <header className="header">
        <h1 className="header-title">Избранные рецепты</h1>
      </header>

      {/* Список рецептов */}
      <main className="recipe-list">
        {recipes.length === 0 ? (
          <p>
            Нет рецептов в избранном
          </p>
        ) : (recipes.map((recipe) => (
          <RecipeListItem recipeData={recipe}
            origin="/favorites" />
        )))}
      </main>
      <Navigation />
    </div>
  );
}