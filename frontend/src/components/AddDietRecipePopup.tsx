import { useState } from "react";
import { Recipe } from "../types/Types.tsx";
import { AutocompleteSelect } from "./AutocompleteSelect";
import { FavoriteRecipesList } from "./FavoriteRecipesList";

interface AddDietRecipeProps {
    mealsNames: string[];
    onApply: (recipe: Recipe, meal: string) => void;
    onClose: () => void;
}

export function AddDietRecipePopup({ mealsNames, onApply, onClose } : AddDietRecipeProps) {
    const [chosenMeal, setChosenMeal] = useState<string>(
        mealsNames.length > 0 ? mealsNames[0] : "");
    const [chosenRecipe, setChosenRecipe] = useState<Recipe | null>(null);
    
    const handleMealSelect = (tag: string) => {
        setChosenMeal(tag);
    };

    const ok = () => {
        if (chosenRecipe != null && chosenMeal.length > 0) {
            onApply(chosenRecipe, chosenMeal);
        }
    };

    return (
        <div
        className="container">
            {mealsNames.length !== 0 && (
                <AutocompleteSelect
                    allTagsList={mealsNames}
                    defaultTag={chosenMeal}
                    sectionTitle="Название приёма пищи"
                    sectionDescription="Приём пищи"
                    inputPlaceholder="Введите название или выберите из списка"
                    onSelect={handleMealSelect} />
            )}
            <div className="recipes-list">
                <FavoriteRecipesList
                    showLikeButton={false}
                    onRecipeClick={(recipe: Recipe) => setChosenRecipe(recipe)} />
            </div>
            <button onClick={ok}>Выбрать</button>
            <button onClick={onClose}>Отмена</button>
        </div>
    );
}