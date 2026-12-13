import { Recipe } from '../types/Types'
import { Navigation } from '../components/Navigation.tsx';

interface RecipeDetailsProps {
    recipe: Recipe;
    onClose: () => void;
}

export function RecipeDetails({ recipe, onClose }: RecipeDetailsProps) {
    return (
        <div className='recipe-details'>
            <img src={recipe.imageUrl} alt={recipe.title} className="detail-image" />
            <h1 className="detail-title">{recipe.title}</h1>
            <p className="detail-description">{recipe.description}</p>
            <p>Калории: {recipe.calories}</p>
            <p>Белки: {recipe.proteins}</p>
            <p>Жиры: {recipe.fats}</p>
            <p>Углеводы: {recipe.carbs}</p>
            <ul>
                Ингредиенты
                {recipe.ingredients.map((ingredient) => {
                    switch (ingredient.measure) {
                        case "г":
                            if (ingredient.amount > 1000) {
                                return <li>{ingredient.title}: {ingredient.amount / 1000} кг</li>;
                            }
                                return <li>{ingredient.title}: {ingredient.amount} г</li>;
                        case "мл":
                            if (ingredient.amount > 1000) {
                                return <li>{ingredient.title}: {ingredient.amount / 1000} л</li>;
                            }
                                return <li>{ingredient.title}: {ingredient.amount} мл</li>;
                        default:
                            return <li>{ingredient.title}: {ingredient.amount} {ingredient.measure}</li>;
                    }
                })}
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
            {recipe.instruction.map((step) => (
                <article>
                    {step.title.length !== 0 && (<h2>{step.title}</h2>)}
                    {step.title.length !== 0 && (
                        <img src={step.photo}
                            alt={step.title} /> )}
                    {step.title.length !== 0 && (<p>{step.text}</p>)}
                </article>
            ))}
            <button onClick={onClose}>Закрыть</button>
        </div>
    );
}