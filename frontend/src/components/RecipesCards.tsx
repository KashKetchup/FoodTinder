import { useEffect, useState } from 'react';
import type { Recipe } from '../types/Types.tsx';
import { RecipeCard } from './RecipeCard.tsx';
import '../styles/RecipesCards.css';

interface RecipesCardsProps {
    recipes: Recipe[];
    hasMore: boolean;
    needMore: (from: number) => void;
    onRecipeOpen: (openRecipe: Recipe) => void;
}

export function RecipesCards({ recipes, hasMore, needMore, onRecipeOpen }: RecipesCardsProps) {
    const [recipeIndex, setRecipeIndex] = useState(0);

    const resetTempered = async () => {
        const requestOptions = {
            method: 'POST'
        };
        const status = await fetch('/backend/untemper', requestOptions)
            .then(response => response.json());
        if (status.state_flag === 0) {
            alert("Ошибка сервера");
            return;
        }
        if (status.untemper_flag === 0) {
            alert("Не удалось сбросить заглушённые рецепты");
            return;
        }
        needMore(0);
        setRecipeIndex(0);
    };

    const next = () => {
        if ((recipeIndex + 1) % 5 === 0) {
            needMore(0);
        }        
        setRecipeIndex((prev) => prev + 1);
    };

    useEffect(() => {
        if (hasMore && recipes[recipeIndex % 5] === undefined) {
            needMore(0);
        }
    }, []);

    if (recipes[recipeIndex % 5] === undefined) {
        if (hasMore) {
            return (
                <div className="loading-container">
                    <div className="spinner"></div>
                </div>
                );
        } else {
            return (
                <div className="cards-no-more">
                    <h2>Упс, рецепты закончились...</h2>
                    <button onClick={resetTempered}>&lt; Смотреть c начала</button>
                </div>
            );
        }
    }

    const curRecipe = recipes[recipeIndex % 5];

  // Основной рендер
    return (
        <RecipeCard
            key={curRecipe.id} 
            recipeData={curRecipe}
            onOpen={() => onRecipeOpen(curRecipe)}
            onNext={next} />
    );
}