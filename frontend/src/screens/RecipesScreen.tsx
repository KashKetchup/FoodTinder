import { useState } from "react";
import './RecipesScreen.css';
import { Filters } from '../components/Filters';
import { RecipeDetails } from '../components/RecipeDetails';
import { RecipesList } from "../components/RecipesList";
import { RecipesCards } from "../components/RecipesCards";
import { Navigation } from "../components/Navigation";
import { FiltersValues, Recipe } from '../types/Types.tsx';

export default function RecipesScreen() {
    const emptyFilters = {
        incIngs: [],
        excIngs: [],
        incTags: [],
        excTags: [],
    };
    const [mode, setMode] = useState(true);
    const [openedRecipe, setOpenedRecipe] = useState<Recipe | null>(null);
    const [filterOpen, setFilterOpen] = useState(false);
    const [recipes, setRecipes] = useState<Recipe[]>([]);
    const [hasMore, setHasMore] = useState(true);
    const [filters, setFilters] = useState<FiltersValues>(emptyFilters);

    const fetchRecipes = async (offset: number, newFilters: FiltersValues) => {
        return fetch(`/backend/recipes?in_ingr=${newFilters.incIngs.map((tag) => tag.id).join(',')}` +
                                    `&ex_ingr=${newFilters.excIngs.map((tag) => tag.id).join(',')}` + 
                                    `&in_tag=${newFilters.incTags.map((tag) => tag.id).join(',')}` + 
                                    `&ex_tag=${newFilters.excTags.map((tag) => tag.id).join(',')}` +
                                    `&from=${offset}` +
                                    `&tempered=${mode ? 1 : 0}`)
            .then((response) => {
                return response.json();
            })
            .catch((error) => {
                console.error('Ошибка загрузки рецептов:', error);
            });
    };

    const loadData = async (offset: number, newFilters: FiltersValues) => {
        try {
            const newRecipes: Recipe[] = await fetchRecipes(offset, newFilters);
            setHasMore(newRecipes.length === 5);
            if (mode) {
              setRecipes(newRecipes);
            } else {
              setRecipes((oldRecipes) => [...oldRecipes, ...newRecipes]);              
            }
        } catch (error) {
            console.error('Ошибка загрузки рецептов: ', error);
        }
    };

    const clearFilters = () => {
      setFilters(emptyFilters);
      setHasMore(false);
      setRecipes([]);
      loadData(0, emptyFilters);
    };

    const applyFilters = (newFilters: FiltersValues) => {
      setFilters(newFilters);
      setHasMore(false);
      setRecipes([]);
      loadData(0, newFilters);
      setFilterOpen(false);
    };

    const loadMore = (from: number) => {
      loadData(from, filters);
    };

    return (
      <div className="container">
        <header className="header"><h1>Рецепты</h1></header>
        <main>
          {openedRecipe !== null && (
            <RecipeDetails 
              recipe={openedRecipe}
              onClose={() => setOpenedRecipe(null)} />
          )}
          {filterOpen && (
            <Filters 
              filters={filters}
              onApply={applyFilters} />
          )}
          <button 
            onClick={() => {
              setHasMore(true);
              setRecipes([]);
              setMode(!mode);}}>
            Показать {mode ? "списком" : "карточками"}
          </button>
          <button className="btn-filter" onClick={() => setFilterOpen(true)}>
            Фильтры
          </button>
          <button className="btn-clear-filters" onClick={clearFilters}>
            Очистить фильтры
          </button>
          {mode ? 
            (<RecipesCards 
              recipes={recipes}
              hasMore={hasMore}
              needMore={loadMore}
              onRecipeOpen={(recipe: Recipe) => setOpenedRecipe(recipe)} />) : 
            (<RecipesList 
              recipes={recipes}
              hasMore={hasMore}
              showLikeButton={true}
              noRecipesMessage="Нет рецептов, удовлетворяющих фильтрам"
              needMore={loadMore}
              onRecipeClick={(recipe: Recipe) => setOpenedRecipe(recipe)}/>)}
          </main>
        <Navigation />
      </div>);
}