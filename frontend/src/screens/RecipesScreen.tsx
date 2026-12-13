import { useState , useEffect} from "react";
import { useSearchParams } from 'react-router-dom';
import './RecipesScreen.css';
import { Filters } from '../components/Filters';
import { RecipeDetails } from '../components/RecipeDetails';
import { RecipesList } from "../components/RecipesList";
import { RecipesCards } from "../components/RecipesCards";
import { Navigation } from "../components/Navigation";
import { Recipe } from '../types/Types.tsx';

export default function RecipesScreen() {
    const [mode, setMode] = useState(true);
    const [openedRecipe, setOpenedRecipe] = useState<Recipe | null>(null);
    const [filterOpen, setFilterOpen] = useState(false);
    const [recipes, setRecipes] = useState<Recipe[]>([]);
    const [hasMore, setHasMore] = useState(true);
    const [searchParams, setSearchParams] = useSearchParams();

    const fetchRecipes = async (offset: number) => {
        return fetch(`/backend/recipes?in_ingr=${searchParams.get("include_ingredients") || ""}` +
                                    `&ex_ingr=${searchParams.get("exclude_ingredients") || ""}` + 
                                    `&in_tag=${searchParams.get("include_tags") || ""}` + 
                                    `&ex_tag=${searchParams.get("exclude_tags") || ""}` +
                                    `&from=${offset}` +
                                    `&tempered=${mode ? 1 : 0}`)
            .then((response) => {
                return response.json();
            })
            .catch((error) => {
                console.error('Ошибка загрузки рецептов:', error);
            });
    };

    const loadData = async (offset: number) => {
        try {
            const newRecipes: Recipe[] = await fetchRecipes(offset);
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
      
    useEffect(() => {
        setRecipes([]);
    }, [mode]);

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
              onApply={() => {
                setFilterOpen(false);
                loadData(0);
              }} />
          )}
          <button 
            onClick={() => setMode(!mode)}>
            Показать {mode ? "списком" : "карточками"}
          </button>
          <button className="btn-filter" onClick={() => setFilterOpen(true)}>
            Фильтры
          </button>
          {mode ? 
            (<RecipesCards 
              recipes={recipes}
              hasMore={hasMore}
              needMore={loadData}
              onRecipeOpen={(recipe: Recipe) => setOpenedRecipe(recipe)} />) : 
            (<RecipesList 
              recipes={recipes}
              hasMore={hasMore}
              showLikeButton={true}
              noRecipesMessage="Нет рецептов, удовлетворяющих фильтрам"
              needMore={loadData}
              onRecipeClick={(recipe: Recipe) => setOpenedRecipe(recipe)}/>)}
          </main>
        <Navigation />
      </div>);
}