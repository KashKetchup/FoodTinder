import { Recipe } from '../types/Types'
import "../styles/PopupWindows.css";
import "../styles/RecipeDetails.css";

interface RecipeDetailsProps {
    recipe: Recipe;
    onClose: () => void;
}

export function RecipeDetails({ recipe, onClose }: RecipeDetailsProps) {
    return (
        <div className="popup-overlay">
            <div className='recipe-details'>
                {recipe.imageUrl !== undefined && recipe.imageUrl.length !== 0 && (
                    <img src={recipe.imageUrl} alt={recipe.title} className="detail-image" />)}
                <h2 className="detail-title">{recipe.title}</h2>
                <p className="detail-description">{recipe.description}</p>
                <ul className="detail-list detail-cpfc">
                    <span className="detail-list-title">КБЖУ:</span>
                    <li>Калории: {recipe.calories}</li>
                    <li>Белки: {recipe.proteins}</li>
                    <li>Жиры: {recipe.fats}</li>
                    <li>Углеводы: {recipe.carbs}</li>
                </ul>
                <ul className="detail-list detail-ingredients">
                    <span className="detail-list-title">Ингредиенты:</span>
                    {recipe.ingredients.map((ingredient) => {
                        let value;
                        let measure;
                        switch (ingredient.measure) {
                            case "г":
                                if (ingredient.amount > 1000) {
                                    value = ingredient.amount / 1000;
                                    measure = "кг";
                                } else {
                                    value = ingredient.amount;
                                    measure = "г";
                                }
                                break;
                            case "мл":
                                if (ingredient.amount > 1000) {
                                    value = ingredient.amount / 1000;
                                    measure = "л";
                                } else {
                                    value = ingredient.amount;
                                    measure = "мл";
                                }
                                break;
                            default:
                                value = ingredient.amount;
                                measure = ingredient.measure;
                        }
                        return (
                            <li>
                                <span className="detail-dots">
                                    <span className="detail-list-item">{ingredient.title}</span>
                                    <span className="detail-list-value">{value} {measure}</span>
                                </span>
                            </li>
                        );
                    })}
                </ul>
                <ul className="detail-list detail-tags">
                    <span className="detail-list-title">Теги:</span>
                    <div className="detail-tag-block">
                        {recipe.tags.map((tag) => (
                            <li>{tag.title}</li>
                        ))}
                    </div>
                </ul>
                <label>
                    Сложность
                    <meter min={0} max={10} 
                        low={3} high={6}
                        value={recipe.difficulty}>{recipe.difficulty}/10</meter>           
                </label>
                <p>Время приготовления: {recipe.cookingTime} мин</p>
                {recipe.instruction.map((step) => (
                    <article className="detail-step">
                        {step.title !== undefined && step.title.length !== 0 && (
                            <h3 className="detail-step-title">{step.title}</h3>)}
                        {step.photo !== undefined && step.photo.length !== 0 && (
                            <img className="detail-step-photo" 
                                src={step.photo}
                                alt={step.title} /> )}
                        {step.text !== undefined && step.text.length !== 0 && (
                            <p className="detailt-step-text">{step.text}</p>)}
                    </article>
                ))}
                <button className="back-button"
                    onClick={onClose}>Закрыть</button>
            </div>
        </div>
    );
}