import { useEffect, useState } from 'react';
import type { Period, Recipe } from '../types/Types.tsx';
import { Navigation } from '../components/Navigation.tsx';
import './DietsScreen.css';
import './SearchScreen.css';
import { AddDietRecipePopup } from '../components/AddDietRecipePopup.tsx';

export default function DietsScreen() {
  const [meals, setMeals] = useState<string[]>(["Завтрак", "Обед", "Ужин"]);
  const [favRecipes, setFavRecipes] = useState<Recipe[]>([]);
  const [periods, setPeriods] = useState<Period[]>([
    {id: "day", title: "1 день", diets: {dayDiets: [{}]}},
    {id: "three", title: "3 дня", diets: {dayDiets: [{}, {}, {}]}},
    {id: "week", title: "7 дней", diets: {dayDiets: [{}, {}, {}, {}, {}, {}, {}]}},]);
  const [activePeriod, setActivePeriod] = useState<number>(0);
  const [openAdd, setOpenAdd] = useState(false);
  const [addIndex, setAddIndex] = useState(0);
  const [loading, setLoading] = useState(true);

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
      const dataPeriods = await fetchPeriods();
      setFavRecipes(dataRecipes);
      setPeriods(dataPeriods);
    } catch (error) {
      console.error('Ошибка загрузки избранных рецептов:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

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
          diets: {
            ...period.diets,
            dayDiets: period.diets.dayDiets.map((dayDiet, dayDietIndex) => {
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
    }
    setOpenAdd(false);
  };

  const removeRecipe = (recipeRemove: Recipe, chosenMeal: string, removeIndex: number) => {
    if (Object.hasOwn(periods[activePeriod].diets.dayDiets[removeIndex], chosenMeal)) {
      setPeriods((oldPeriods) => oldPeriods.map((period, periodIndex) => {
        if (periodIndex !== activePeriod) {
          return period;
        }
        return {
          ...period,
          diets: {
            ...period.diets,
            dayDiets: period.diets.dayDiets.map((dayDiet, dayDietIndex) => {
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
      {openAdd && (
        <AddDietRecipePopup
          mealsNames={meals}
          recipes={favRecipes} 
          onApply={addRecipe}/>
      )}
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
                id={period.id}
                checked={index === activePeriod} 
                onChange={() => setActivePeriod(index)}/>
              {period.title}
            </label>
          ))}
        </fieldset>
        {periods[activePeriod].diets.dayDiets.map((dayDiet, index) => (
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
        <button>
          Список покупок
        </button>
      </main>
      <Navigation />
    </div>
  );
}