import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Recipe } from "../types/Types";

interface RecipeItemListProps {
    recipeData: Recipe;
    origin: string;
}

export function RecipeLikeButton({ recipeData, origin } : RecipeItemListProps) {
    const navigate = useNavigate();
    const [recipe, setRecipe] = useState(recipeData);
    const requestLogin = () => {
        navigate(`/login?redirect=${origin}`);
    };

    const toggleFavorite = async () => {
        if (document.cookie.match("(^|;)\\s*token\\s*=\\s*([^;]+)") === null) {
            requestLogin();
            return;
        }
        const requestOptions = {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                recipeId: recipe.id,
                operation: recipe.favorite ? 1 : 0,
            })
        };
        const status = await fetch('/backend/like', requestOptions)
            .then(response => response.json());
        if (status.state_flag === 0) {
            alert("Ошибка сервера");
            return;
        }
        if (status.access_flag === 0) {
            requestLogin();
            return;
        }
        if (status.like_flag === 0) {
            alert("Не удалось поменять состояние рецепта");
            return;
        }
        setRecipe((oldRecipe) => {return {...oldRecipe, favorite: !oldRecipe.favorite};});
    };

    return (
        <label>
            <input type="checkbox"
                className="like-recipe-button"
                checked={recipe.favorite} 
                onChange={toggleFavorite} />
        </label>
    );
}