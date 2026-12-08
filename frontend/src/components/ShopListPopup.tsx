import { Ingredient } from "../types/Types.tsx";

interface ShopListProps {
    ingredients: Ingredient[];
    onClose: () => void;
}

export function ShopListPopup({ 
    ingredients, onClose} : ShopListProps) {
    return (
        <div
        className="container">
            {ingredients.length === 0 ? (
                <p>Нет ингредиентов</p>
            ) : (
                ingredients.map((ingredient) => (
                    <p key={ingredient.id}>
                        {ingredient.title} {ingredient.amount} {ingredient.measure}
                    </p>
                ))
            )}
            <button onClick={onClose}>Закрыть</button>
        </div>
    );
}