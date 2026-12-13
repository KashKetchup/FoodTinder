import { useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { Recipe } from "../types/Types";

interface RecipeCardProps {
    recipeData: Recipe;
    onOpen: () => void;
    onNext: () => void;
}

export function RecipeCard({ recipeData, onOpen, onNext } : RecipeCardProps) {
    const navigate = useNavigate();
    const [recipe, setRecipe] = useState(recipeData);
    const [searchParams, setSearchParams] = useSearchParams();

    const requestLogin = () => {
        navigate(`/login?redirect=/recipes?in_ingr=${searchParams.get("include_ingredients") || ""}` +
                                        `&ex_ingr=${searchParams.get("exclude_ingredients") || ""}` + 
                                        `&in_tag=${searchParams.get("include_tags") || ""}` + 
                                        `&ex_tag=${searchParams.get("exclude_tags") || ""}` +
                                        `&tempered=1`);
    };

    const temperRecipe = async () => {
        const requestOptions = {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                recipeId: recipe.id
            })
        };
        const status = await fetch('/backend/temper', requestOptions)
            .then(response => response.json());
        if (status.state_flag === 0) {
            alert("Ошибка сервера");
            return;
        }
        if (status.temper_flag === 0) {
            alert("Не удалось заглушить рецепт");
            return;
        }
        onNext();
    };

    const toggleFavorite = async () => {
        if (!recipe.favorite) {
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
            setRecipe((oldRecipe) => {
                return {...oldRecipe, favorite: !oldRecipe.favorite}});
        }
        temperRecipe();
    };

    return (
        <div>
            <div className="recipe-info">
                <img src={recipe.imageUrl} 
                    alt={recipe.title} 
                    className="detail-image" />
                <h1 className="detail-title">{recipe.title}</h1>
                <p className="detail-description">{recipe.description}</p>
                <p>Калории: {recipe.calories}</p>
                <p>Белки: {recipe.proteins}</p>
                <p>Жиры: {recipe.fats}</p>
                <p>Углеводы: {recipe.carbs}</p>
                <ul>
                    Ингредиенты
                    {recipe.ingredients.map((ingredient) => (
                        <li>{ingredient.title}</li>
                    ))}
                </ul>
                <ul>
                    Теги
                    {recipe.tags.map((tag) => (
                        <li>{tag.title}</li>
                    ))}
                </ul>
                <label>
                    Сложность
                    <meter min={0} max={10} 
                        low={3} high={6}
                        value={recipe.difficulty}>{recipe.difficulty}/10</meter>           
                </label>
                <p>Время приготовления: {recipe.cookingTime}</p>
            </div>
            <fieldset>
                <button onClick={temperRecipe}>Скрыть</button>
                <button onClick={onOpen}>Раскрыть</button>
                <label>
                    <input 
                        type="checkbox" 
                        checked={recipe.favorite}
                        onClick={toggleFavorite} />
                    В избранное
                </label>
            </fieldset>
        </div>
    );
}