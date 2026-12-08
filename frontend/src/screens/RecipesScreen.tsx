import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import type { Recipe } from '../types/Types.tsx';
import { Navigation } from '../components/Navigation.tsx';
import './RecipesScreen.css';
import './SearchScreen.css';
import { Filters } from '../components/Filters.tsx';
import RecipeListItem from '../components/RecipeListItem.tsx';

export default function RecipesScreen() {
  const [recipes, setRecipes] = useState<Recipe[]>([]);
  const [loading, setLoading] = useState(true);
  const [filterOpen, setFilterOpen] = useState(false);
  
  const [searchParams, setSearchParams] = useSearchParams();

  const fetchRecipes = async () => {
    return fetch(`/backend/recipes?in_ingr=${searchParams.get("include_ingredients") || ""}` +
                                  `&ex_ingr=${searchParams.get("exclude_ingredients") || ""}` + 
                                  `&in_tag=${searchParams.get("include_tags") || ""}` + 
                                  `&ex_tag=${searchParams.get("exclude_tags") || ""}`)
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
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const data = await fetchRecipes();
      setRecipes(data);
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

  if (filterOpen) {
      return <Filters 
        onApply={() => {
            setFilterOpen(false);
            loadData();
        }}/>;
  }

  return (
    <div className="container">
      {/* Заголовок по центру */}
      <header className="header">
        <h1 className="header-title">Вкусные Рецепты</h1>
      </header>
      <button className="btn-filter" onClick={() => setFilterOpen(true)}>
        Фильтры
      </button>

      {/* Список рецептов */}
      <main className="recipe-list">
        {recipes.length === 0 ? (
          <p>
            Нет рецептов, удовлетворяющих фильтрам
          </p>
        ) : (recipes.map((recipe) => (
          <RecipeListItem recipeData={recipe}
            origin="/recipes" />
        )))}
      </main>
      <Navigation />
    </div>
  );
}