import { Recipe } from "../types/Types";
import "../styles/RecipesListItem.css";

interface RecipeItemListProps {
    recipe: Recipe;
    onClick: (arg0: Recipe) => void;
}

export function RecipeListItem({ recipe, onClick } : RecipeItemListProps) {
    return (
        <div key={recipe.id}
            className="list-recipe-block"
            onClick={() => onClick(recipe)}>
            {recipe.imageUrl !== undefined && recipe.imageUrl.length !== 0 && (
                <img src={recipe.imageUrl}
                    alt={recipe.title}
                    className="list-recipe-image"/>)}
            <div className="list-recipe-info">
                <h2 className="list-recipe-title">{recipe.title}</h2>
                <p className="list-recipe-description">{recipe.description}</p>
            </div>
        </div>
    );
}