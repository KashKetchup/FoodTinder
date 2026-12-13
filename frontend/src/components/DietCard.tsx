import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import type { Diet, Recipe, Ingredient } from '../types/Types.tsx';
import '../screens/DietsScreen.css';
import '../screens/SearchScreen.css';
import { AddDietRecipePopup } from '../components/AddDietRecipePopup.tsx';
import { ShopListPopup } from '../components/ShopListPopup.tsx';
import { RecipeDetails } from '../components/RecipeDetails';

interface DietsCardProps {
    name: string;
    id: number;
    startMeals: string[];
    onMealsUpdate: (names: string[]) => void;
    onClose: () => void;
};

export function DietsCard({ name, id, startMeals, 
    onMealsUpdate, onClose }: DietsCardProps) {
  const [meals, setMeals] = useState<string[]>(startMeals);
  const [diet, setDiet] = useState<Diet>();
  const [openAdd, setOpenAdd] = useState(false);
  const [openList, setOpenList] = useState(false);
  const [addIndex, setAddIndex] = useState(0);
  const [ingredients, setIngredients] = useState<Ingredient[]>([]);
  const [openedRecipe, setOpenedRecipe] = useState<Recipe | null>(null);
  const [dayDietIndex, setDayDietIndex] = useState(0);
  const navigate = useNavigate();

  const requestLogin = () => {
    navigate(`/login?redirect=/diet?id=${id}`);
  };

  const fetchDiet = async () => {
    return fetch(`/backend/diet?id=${id}`)
        .then((response) => {
          return response.json();
        })
        .catch((error) => {
          console.error('Ошибка загрузки рецептов:', error);
        });
  };

  const loadData = async () => {
    try {
      const dataDiet = await fetchDiet();
      if (dataDiet.state_flag === 0) {
        alert("Ошибка сервера");
        return;
      }
      if (dataDiet.access_flag === 0) {
        requestLogin();
        return;
      }
      if (dataDiet.access_flag === 2) {
        alert("Вы не можете просматривать чужие рационы");
        return;
      }
      setDiet(dataDiet.diet);
    } catch (error) {
      console.error('Ошибка загрузки избранных рецептов:', error);
    }
  };

  useEffect(() => {
    if (document.cookie.match("(^|;)\\s*token\\s*=\\s*([^;]+)") === null) {
        requestLogin();
        return;
    }
    loadData();
  }, []);


    const updateDiet = async (dayNumber: number, mealName: string, 
      recipeId: number, isDelete: Boolean) => {
        const requestOptions = {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              mealsNames: meals,
              dietUpdate: {
                dietId: id,
                dayNumber: dayNumber,
                mealName: mealName,
                recipeId: recipeId,
              },
              isDelete: isDelete,
            })
        };
        const status = await fetch('/backend/diet', requestOptions)
            .then(response => response.json());
        if (status.state_flag === 0) {
            alert("Ошибка сервера");
            return;
        }
        if (status.update_flag === 0) {
            alert("Не удалось обновить данные рационов");
            return;
        }
    };

useEffect(() => {
    onMealsUpdate(meals);
}, [meals]);

  if (diet === undefined) {
    return (
      <div className="loading-container">
        <div className="spinner"></div>
      </div>
    );
  }

  const addRecipe = (recipeAdd: Recipe, chosenMeal: string) => {
    if (!meals.includes(chosenMeal)) {
        setMeals((oldMealsNames) => [...oldMealsNames, chosenMeal]);
    }
    console.log(diet);
    setDiet((oldDiet) => {
        if (oldDiet === undefined) {
            return oldDiet;
        }
        return {
            dayDiets: oldDiet.dayDiets.map((dayDiet, dayDietIndex) => {
                if (dayDietIndex !== addIndex) {
                    return dayDiet;
                }
                const newRecipes = Object.hasOwn(dayDiet, chosenMeal) ? 
                    [...dayDiet[chosenMeal], recipeAdd] : [recipeAdd];
                return {
                    ...dayDiet,
                    [chosenMeal]: newRecipes,
                };
            }),
        }
    });
    updateDiet(addIndex, chosenMeal, recipeAdd.id, false);
    setOpenAdd(false);
  };

  const removeRecipe = (recipeRemove: Recipe, chosenMeal: string, removeIndex: number) => {
    if (Object.hasOwn(diet.dayDiets[removeIndex], chosenMeal)) {
      setDiet((oldDiet) => {
        if (oldDiet === undefined) {
            return oldDiet;
        }
        return {
            dayDiets: oldDiet.dayDiets.map((dayDiet, dayDietIndex) => {
              if (dayDietIndex !== removeIndex) {
                return dayDiet;
              }
              const newRecipes = dayDiet[chosenMeal].filter((recipe) => recipe !== recipeRemove);
              if (newRecipes.length === 0) {
                const {[chosenMeal]: _, ...newDiet} = dayDiet;
                return newDiet;
              }
              return {
                ...dayDiet,
                [chosenMeal]: newRecipes,
              };
            }),
          }
        });
      updateDiet(removeIndex, chosenMeal, recipeRemove.id, true);
    }
  };

  const summarizeIngredients = () => {
    const ingredientsList = Array.from(diet.dayDiets
      .flatMap((dayDiet) => Object.values(dayDiet).flat())
      .flatMap((recipe) => recipe.ingredients).reduce((map, item) => {
        const existing = map.get(item.id);
        if (existing) {
          existing.amount += item.amount;
        } else {
          map.set(item.id, {...item});
        }
        return map;
      }, new Map<number, Ingredient>()).values());
    setIngredients(ingredientsList);
    setOpenList(true);
  };

  const nextDayDiet = () => {
    if (dayDietIndex < diet.dayDiets.length - 1) {
      setDayDietIndex((oldDayDietIndex) => oldDayDietIndex + 1);
    }
  }

  const prevDayDiet = () => {
    if (dayDietIndex > 0) {
      setDayDietIndex((oldDayDietIndex) => oldDayDietIndex - 1);
    }
  }

  return (
    <div className="container">
      <header className="header">
        <h1 className="header-title">{name}</h1>
      </header>
      {openList && (
        <ShopListPopup
          ingredients={ingredients} 
          onClose={() => setOpenList(false)}/>)
      }
      {openAdd && (
        <AddDietRecipePopup
          mealsNames={meals}
          onApply={addRecipe}
          onClose={() => setOpenAdd(false)}/>)
      }
      {openedRecipe !== null && (
        <RecipeDetails 
            recipe={openedRecipe} 
            onClose={() => setOpenedRecipe(null)} />
      )}
      <main>
        <button id="next-day-diet"
          disabled={dayDietIndex === 0}
          onClick={prevDayDiet}>&lt;</button>
        <button  id="prev-day-diet"
          disabled={dayDietIndex === diet.dayDiets.length - 1}
          onClick={nextDayDiet}>&gt;</button>
        {diet.dayDiets.map(
          (dayDiet, index) => index === dayDietIndex && (
          <section key={index}>
            <h2>День {index + 1}</h2>
            {meals.map((meal) => (Object.hasOwn(dayDiet, meal) && (
              <div key={meal}>
                <p>{meal}</p>
                {dayDiet[meal].map((recipe) => (
                  <div key={recipe.id}>
                    <div className="recipe-info"
                      onClick={() => setOpenedRecipe(recipe)}>
                        <img src={recipe.imageUrl} alt={recipe.title}/>
                        <p>{recipe.title}</p>
                    </div>
                    <button
                      onClick={() => removeRecipe(recipe, meal, index)}>x</button>
                  </div>           
                ))}
              </div>
            )))}
            <button
              id='add-recipe'
              onClick={() => {
                setAddIndex(index);
                setOpenAdd(true);
              }}>
              [+]
            </button>
          </section>
        ))}
        <button onClick={onClose}>
          К списку
        </button>
        <button onClick={summarizeIngredients}>
          Список покупок
        </button>
      </main>
    </div>
  );
}