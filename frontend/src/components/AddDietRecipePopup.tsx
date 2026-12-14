import { useState } from "react";
import { Recipe } from "../types/Types.tsx";
import { AutocompleteSelect } from "./AutocompleteSelect";
import { FavoriteRecipesList } from "./FavoriteRecipesList";
import '../styles/AddDietRecipePopup.css';
import '../styles/PopupWindows.css';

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
        <div className="popup-overlay">
            <div className="add-diet-recipe-popup">
                <p className="add-diet-recipe-title">Добавить рецепт в рацион</p>
                {mealsNames.length !== 0 && (
                    <AutocompleteSelect
                        allTagsList={mealsNames}
                        defaultTag={chosenMeal}
                        sectionTitle="Выберите приём пищи"
                        sectionDescription="Введите название или выберите из списка"
                        inputPlaceholder="Приём пищи"
                        onSelect={handleMealSelect} />
                )}
                <div className="add-diet-recipes-list">
                    <FavoriteRecipesList
                        showLikeButton={false}
                        onRecipeClick={(recipe: Recipe) => setChosenRecipe(recipe)} />
                </div>
                <fieldset className="add-diet-recipe-action-buttons">
                    <button className="add-diet-recipe-ok"
                        onClick={ok}>Выбрать</button>
                    <button className="add-diet-recipe-cancel"
                        onClick={onClose}>Отмена</button>
                </fieldset>
            </div>
        </div>
    );
}