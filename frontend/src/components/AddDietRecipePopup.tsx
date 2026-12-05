import { useState } from "react";
import { Recipe } from "../types/Types.tsx";

interface AddDietRecipeProps {
    recipes: Recipe[];
    mealsNames: string[];
    onApply: (arg0: Recipe | null, arg1: string | null) => void;
}

export function AddDietRecipePopup({ 
    recipes, mealsNames, onApply } : AddDietRecipeProps) {
    const [openHint, setOpenHint] = useState(false);
    const [chosenMeal, setChosenMeal] = useState<string>(
        mealsNames.length !== 0 ? mealsNames[0] : "");
    
    const handleRecipePress = (Recipe: Recipe) => {
        onApply(Recipe, chosenMeal);
    };

    const cancel = () => {
        onApply(null, null);
    };

    return (
        <div
        className="container">
            {recipes.length !== 0 && mealsNames.length !== 0 && (
                <input
                    type="text"
                    className="meal-input"
                    placeholder="Выберите приём пищи"
                    value={chosenMeal}
                    onFocus={() => setOpenHint(true)}
                    onChange={(e) => setChosenMeal(e.target.value)}
                    onBlur={() => setTimeout(() => setOpenHint(false), 150)}/>
            )}
            {recipes.length !== 0 && mealsNames.length !== 0 && openHint && (
                <ul className="hint-list">
                {mealsNames.map((meal) => (
                    <li className="hint-option"
                    key={meal}
                    onClick={() => {
                        setChosenMeal(meal);
                        setOpenHint(false);
                    }}>
                    {meal}
                    </li>
                ))}
                </ul>
            )}
            <div
            className="Recipes-list">
                {recipes.length === 0 ? (
                    <p>
                    Нет рецептов в избранном
                    </p>
                ) : (recipes.map((recipe) => (
                    <div
                    key={recipe.id}
                    className="Recipe-block"
                    onClick={() => handleRecipePress(recipe)}>
                        <img
                            src={recipe.imageUrl}
                            alt={recipe.title}
                            className="Recipe-image"
                        />
                        <div className="Recipe-info">
                            <h2 className="Recipe-title">{recipe.title}</h2>
                        </div>
                    </div>
                )))}
            </div>
            <button onClick={cancel}>Отмена</button>
        </div>
    );
}