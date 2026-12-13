import { Recipe } from "../types/Types";

interface RecipeItemListProps {
    recipe: Recipe;
    onClick: (arg0: Recipe) => void;
}

export function RecipeListItem({ recipe, onClick } : RecipeItemListProps) {
    return (
        <div key={recipe.id}
            className="recipe-block"
            onClick={() => onClick(recipe)}>
            <img src={recipe.imageUrl}
                alt={recipe.title}
                className="recipe-image"/>
            <div className="recipe-info">
                <h2 className="recipe-title">{recipe.title}</h2>
                <p className="recipe-description">{recipe.description}</p>
            </div>
        </div>
    );
}