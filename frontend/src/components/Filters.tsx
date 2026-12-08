import { useState, useEffect } from "react";
import { Tag } from "../types/Types.tsx";
import { useSearchParams } from "react-router-dom";
import { AutocompleteInput } from "./AutocompleteInput";
import { Navigation } from "./Navigation";

interface FiltersProps {
    onApply: () => void;
}

export function Filters({ onApply } : FiltersProps) {
    const [searchParams, setSearchParams] = useSearchParams();

    const [allIngs, setAllIngs] = useState<Tag[]>([]);
    const [allTags, setAllTags] = useState<Tag[]>([]);
    
    useEffect(() => {
        fetch("/backend/search")
            .then((res) => res.json())
            .then((data) => {
                setAllIngs(data.ingredients);
                setAllTags(data.tags)
            });
    }, []);

    const handleClearAll = () => {
        setSearchParams({});
    };

    const handleSubmit = () => {
        onApply();
    }

    return (
        <div className="search-container">
        <header className="search-header">
            <h1>Фильтр рецептов</h1>
        </header>

        <AutocompleteInput
            paramName="exclude_ingredients"
            allTagsList={allIngs}
            sectionTitle="Black List ингредиентов"
            sectionDescription="Ингредиенты, которые НЕ должны быть в рецепте"
            inputPlaceholder="Введите ингредиент и нажмите ','"
            emptyMessage="Нет запрещённых ингредиентов"
            isBlackList={true} />

        <AutocompleteInput
            paramName="include_ingredients"
            allTagsList={allIngs}
            sectionTitle="White List ингредиентов"
            sectionDescription="Обязательные ингредиенты"
            inputPlaceholder="Введите ингредиент и нажмите ','"
            emptyMessage="Нет обязательных ингредиентов"
            isBlackList={false} />
            
        <AutocompleteInput
            paramName="exclude_tags"
            allTagsList={allTags}
            sectionTitle="Black List тегов"
            sectionDescription="Теги, которыми НЕ должен быть отмечен рецепт"
            inputPlaceholder="Введите тег и нажмите ','"
            emptyMessage="Нет запрещённых тегов"
            isBlackList={true} />
            
        <AutocompleteInput
            paramName="include_tags"
            allTagsList={allTags}
            sectionTitle="White List тегов"
            sectionDescription="Обязательные теги"
            inputPlaceholder="Введите тег и нажмите ','"
            emptyMessage="Нет обязательных тегов"
            isBlackList={false} />
        
        <div className="action-buttons">
            <button className="btn-clear" onClick={handleClearAll}>
            🗑️ Очистить всё
            </button>
            
            <button className="btn-search" onClick={handleSubmit}>
            🔍 Поиск рецептов
            </button>
        </div>

        <Navigation />
        </div>
    );
}