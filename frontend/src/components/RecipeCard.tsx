import { useState, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { Recipe } from "../types/Types";
import "../styles/RecipeCard.css";

interface RecipeCardProps {
    recipeData: Recipe;
    onOpen: () => void;
    onNext: () => void;
}

export function RecipeCard({ recipeData, onOpen, onNext } : RecipeCardProps) {
    const navigate = useNavigate();
    const [recipe, setRecipe] = useState(recipeData);
    const [animDirection, setAnimDirection] = useState<boolean | null>(null);

    const cardRef = useRef<HTMLDivElement>(null);
    const [touchStart, setTouchStart] = useState<{ x: number; y: number } | null>(null);

    const requestLogin = () => {
        navigate(`/login?redirect=/recipes`);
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

    const processAction = async (action: boolean) => {
        if (!recipe) return;

        setAnimDirection(action);

        if (action) {
            try {
                await toggleFavorite();
            } catch (error) {
                console.error('Не удалось добавить в избранное, но продолжаем работу:', error);
            }
        } else {
            temperRecipe();
        }
    };

    const handleStart = (clientX: number, clientY: number) => {
        setTouchStart({ x: clientX, y: clientY });
    };

    const handleEnd = (clientX: number, clientY: number) => {
        if (!touchStart || !cardRef.current) return;

        const diffX = clientX - touchStart.x;
        const rect = cardRef.current.getBoundingClientRect();
        const swipeThreshold = window.innerWidth * 0.25;

        if (Math.abs(diffX) >= swipeThreshold) {
            processAction(diffX > 0);
        } else {
            const relX = clientX - rect.left;
            const leftEdge = rect.width * 0.25;
            const rightEdge = rect.width * 0.75;

            if (relX <= leftEdge) {
                processAction(false);
            } else if (relX >= rightEdge) {
                processAction(true);
            }
        }

        setTouchStart(null);
    };

    const onMouseDown = (e: React.MouseEvent) => handleStart(e.clientX, e.clientY);
    const onMouseUp = (e: React.MouseEvent) => handleEnd(e.clientX, e.clientY);
    const onTouchStart = (e: React.TouchEvent) => handleStart(e.touches[0].clientX, e.touches[0].clientY);
    const onTouchEnd = (e: React.TouchEvent) => handleEnd(e.changedTouches[0].clientX, e.changedTouches[0].clientY);

    const stopPropagation = (e: React.MouseEvent | React.TouchEvent) => {
        e.stopPropagation();
    };

    return (
        <div className="recipe-card">
            <div ref={cardRef}
                className={`card-info ${animDirection ? `animate-${animDirection}` : ''}`}
                onMouseDown={onMouseDown}
                onMouseUp={onMouseUp}
                onTouchStart={onTouchStart}
                onTouchEnd={onTouchEnd}>
                {recipe.imageUrl !== undefined && recipe.imageUrl.length !== 0 && (
                    <img src={recipe.imageUrl} 
                        alt={recipe.title} 
                        className="card-image" />)}
                <h2 className="card-title">{recipe.title}</h2>
                <p className="card-description">{recipe.description}</p>
                <ul className="card-list card-ingredient-list">
                    Ингредиенты:
                    {recipe.ingredients.map((ingredient) => (
                        <li key={ingredient.title + ingredient.id}>{ingredient.title}</li>
                    ))}
                </ul>
                <ul className="card-list card-tag-list">
                    Теги:
                    {recipe.tags.map((tag) => (
                        <li key={tag.title + tag.id}>{tag.title}</li>
                    ))}
                </ul>
                <label>
                    Сложность
                    <meter min={0} max={10} 
                        low={3} high={6}
                        value={recipe.difficulty}>{recipe.difficulty}/10</meter>           
                </label>
                <p>Время приготовления: {recipe.cookingTime} мин</p>
            </div>
            <fieldset className="card-buttons">
                <button className="card-btn-temper"
                    onClick={temperRecipe}
                    onMouseDown={stopPropagation}
                    onTouchStart={stopPropagation}>✖️</button>
                <button className="card-btn-open"
                    onClick={onOpen}
                    onMouseDown={stopPropagation}
                    onTouchStart={stopPropagation}>Раскрыть</button>
                <label className="card-btn-fav"
                    onMouseDown={stopPropagation}
                    onTouchStart={stopPropagation}>
                    <input 
                        className="fav-checkbox"
                        type="checkbox" 
                        defaultChecked={recipe.favorite}
                        onClick={toggleFavorite} />
                </label>
            </fieldset>
        </div>
    );
}