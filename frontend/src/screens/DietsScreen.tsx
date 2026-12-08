import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import type { Period, Recipe, Ingredient } from '../types/Types.tsx';
import { Navigation } from '../components/Navigation.tsx';
import './DietsScreen.css';
import './SearchScreen.css';
import { AddDietRecipePopup } from '../components/AddDietRecipePopup.tsx';
import { ShopListPopup } from '../components/ShopListPopup.tsx';

export default function DietsScreen() {
  const [meals, setMeals] = useState<string[]>(["Завтрак", "Обед", "Ужин"]);
  const [favRecipes, setFavRecipes] = useState<Recipe[]>([]);
  const [periods, setPeriods] = useState<Period[]>([
    {id: "day", title: "1 день", diet: {dayDiets: [{}]}},
    {id: "three", title: "3 дня", diet: {dayDiets: [{}, {}, {}]}},
    {id: "week", title: "7 дней", diet: {dayDiets: [{}, {}, {}, {}, {}, {}, {}]}},]);
  const [activePeriod, setActivePeriod] = useState<number>(0);
  const [openAdd, setOpenAdd] = useState(false);
  const [openList, setOpenList] = useState(false);
  const [addIndex, setAddIndex] = useState(0);
  const [loading, setLoading] = useState(true);
  const [ingredients, setIngredients] = useState<Ingredient[]>([]);
  const navigate = useNavigate();

  const requestLogin = () => {
    navigate("/login?redirect=/diets");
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

  const fetchPeriods = async () => {
    return fetch("/backend/diets")
        .then((response) => {
          setLoading(false);
          return response.json();
        })
        .catch((error) => {
          console.error('Ошибка загрузки рецептов:', error);
          setLoading(false);
        });
  };

  const loadData = async () => {
    try {
      const dataRecipes = await fetchRecipes();
      if (dataRecipes.state_flag === 1 && dataRecipes.access_flag === 0) {
        requestLogin();
        return;
      }
      setFavRecipes(dataRecipes.recipes);
      const dataPeriods = await fetchPeriods();
      if (dataPeriods.state_flag === 1 && dataPeriods.access_flag === 0) {
        requestLogin();
        return;
      }
      setMeals(dataPeriods.mealsNames);
      setPeriods(dataPeriods.periods);
    } catch (error) {
      console.error('Ошибка загрузки избранных рецептов:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (document.cookie.match("(^|;)\\s*token\\s*=\\s*([^;]+)") === null) {
        requestLogin();
        return;
    }
    loadData();
  }, []);


    const updatePeriods = async (period: number, day: number, mealName: string, 
      recipeId: number, isDelete: Boolean) => {
        const requestOptions = {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              mealsNames: meals,
              periodUpdate: {
                period: period,
                day: day,
                mealName: mealName,
                recipeId: recipeId,
              },
              isDelete: isDelete,
            })
        };
        const status = await fetch('/backend/diets', requestOptions)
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

  const addRecipe = (recipeAdd: Recipe | null, chosenMeal: string | null) => {
    if (recipeAdd !== null && chosenMeal !== null && chosenMeal.length !== 0) {
      if (!meals.includes(chosenMeal)) {
        setMeals((oldMealsNames) => {
          return [...oldMealsNames, chosenMeal];
        });
      }
      setPeriods((oldPeriods) => oldPeriods.map((period, periodIndex) => {
        if (periodIndex !== activePeriod) {
          return period;
        }
        return {
          ...period,
          diet: {
            ...period.diet,
            dayDiets: period.diet.dayDiets.map((dayDiet, dayDietIndex) => {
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
        };
      }));
      updatePeriods(activePeriod, addIndex, chosenMeal, recipeAdd.id, false);
    }
    setOpenAdd(false);
  };

  const removeRecipe = (recipeRemove: Recipe, chosenMeal: string, removeIndex: number) => {
    if (Object.hasOwn(periods[activePeriod].diet.dayDiets[removeIndex], chosenMeal)) {
      setPeriods((oldPeriods) => oldPeriods.map((period, periodIndex) => {
        if (periodIndex !== activePeriod) {
          return period;
        }
        return {
          ...period,
          diet: {
            ...period.diet,
            dayDiets: period.diet.dayDiets.map((dayDiet, dayDietIndex) => {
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
        };
      }));
      updatePeriods(activePeriod, removeIndex, chosenMeal, recipeRemove.id, true);
    }
  };

  const summarizeIngredients = () => {
    const ingredientsList = Array.from(periods[activePeriod].diet.dayDiets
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

  if (loading) {
    return (
      <div className="loading-container">
        <div className="spinner"></div>
      </div>
    );
  }

  if (openAdd) {
    return (<AddDietRecipePopup
          mealsNames={meals}
          recipes={favRecipes} 
          onApply={addRecipe}/>);
  }

  if (openList) {
    return (<ShopListPopup
          ingredients={ingredients} 
          onClose={() => setOpenList(false)}/>);
  }

  return (
    <div className="container">
      <header className="header">
        <h1 className="header-title">Рационы</h1>
      </header>
      <main>
        <fieldset>
          {periods.map((period, index) => (
            <label key={period.id}>
              <input
                type="radio"
                name="period"
                id={"period" + period.id}
                checked={index === activePeriod} 
                onChange={() => setActivePeriod(index)}/>
              {period.title}
            </label>
          ))}
        </fieldset>
        {periods[activePeriod].diet.dayDiets.map((dayDiet, index) => (
          <section key={index}>
            <h2>День {index + 1}</h2>
            {meals.map((meal) => (Object.hasOwn(dayDiet, meal) && (
              <div key={meal}>
                <p>{meal}</p>
                {dayDiet[meal].map((recipe) => (
                  <div key={recipe.id}>
                    <p>{recipe.title}</p>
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
        <button onClick={summarizeIngredients}>
          Список покупок
        </button>
      </main>
      <Navigation />
    </div>
  );
}