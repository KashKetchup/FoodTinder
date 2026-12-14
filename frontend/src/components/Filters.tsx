import { useState, useEffect } from "react";
import { FiltersValues, Tag } from "../types/Types.tsx";
import { AutocompleteInput } from "./AutocompleteInput";
import "../styles/PopupWindows.css";
import "../styles/Filters.css"

interface FiltersProps {
    filters: FiltersValues,
    onApply: (newFilters: FiltersValues) => void;
}

export function Filters({ filters, onApply } : FiltersProps) {
    const [allIngs, setAllIngs] = useState<Tag[]>([]);
    const [allTags, setAllTags] = useState<Tag[]>([]);

    const [incTags, setIncTags] = useState<Tag[]>(filters.incTags);
    const [excTags, setExcTags] = useState<Tag[]>(filters.excTags);
    const [incIngs, setIncIngs] = useState<Tag[]>(filters.incIngs);
    const [excIngs, setExcIngs] = useState<Tag[]>(filters.excIngs);

    const allList = [{
                tagsList: incTags, 
                update: setIncTags,
                allTagsList: allTags,
                paramName: "include_tags"
            }, {
                tagsList: excTags, 
                update: setExcTags,
                allTagsList: allTags,
                paramName: "exclude_tags"
            }, {
                tagsList: incIngs, 
                update: setIncIngs,
                allTagsList: allIngs,
                paramName: "include_ingredients"
            }, {
                tagsList: excIngs, 
                update: setExcIngs,
                allTagsList: allIngs,
                paramName: "exclude_ingredients"
            }];

    const handleClearAll = () => {
        allList.forEach((tagsList) => tagsList.update([]));
        onApply({
            incIngs: [],
            excIngs: [],
            incTags: [],
            excTags: []
        });
    };

    const addTag = (tagToAdd: Tag, listToAdd: Tag[]) => {
        allList.find((elem) => elem.tagsList === listToAdd)?.update(
            (oldList) => [...oldList, tagToAdd]);
    };

    const removeTag = (tagToRemove: Tag, listToRemove: Tag[]) => {
        allList.find((elem) => elem.tagsList === listToRemove)?.update(
            (oldList) => oldList.filter((tag) => tag !== tagToRemove));
    };
    
    useEffect(() => {
        fetch("/backend/search")
            .then((res) => res.json())
            .then((data) => {
                setAllIngs(data.ingredients);
                setAllTags(data.tags)
            });
    }, []);

    return (
        <div className="popup-overlay">
            <div className="filters-window">
                <p className="filters-title">Фильтры</p>
                <AutocompleteInput
                    allTagsList={allIngs}
                    tagsList={excIngs}
                    defaultTag={null}
                    sectionTitle="Black List ингредиентов"
                    sectionDescription="Ингредиенты, которые НЕ должны быть в рецепте"
                    inputPlaceholder="Введите ингредиент и нажмите ','"
                    emptyMessage="Нет запрещённых ингредиентов"
                    isBlackList={true}
                    onAdd={addTag}
                    onRemove={removeTag} />
                <AutocompleteInput
                    allTagsList={allIngs}
                    tagsList={incIngs}
                    defaultTag={null}
                    sectionTitle="White List ингредиентов"
                    sectionDescription="Обязательные ингредиенты"
                    inputPlaceholder="Введите ингредиент и нажмите ','"
                    emptyMessage="Нет обязательных ингредиентов"
                    isBlackList={false}
                    onAdd={addTag}
                    onRemove={removeTag} />
                <AutocompleteInput
                    allTagsList={allTags}
                    tagsList={excTags}
                    defaultTag={null}
                    sectionTitle="Black List тегов"
                    sectionDescription="Теги, которыми НЕ должен быть отмечен рецепт"
                    inputPlaceholder="Введите тег и нажмите ','"
                    emptyMessage="Нет запрещённых тегов"
                    isBlackList={true}
                    onAdd={addTag}
                    onRemove={removeTag} />
                <AutocompleteInput
                    allTagsList={allTags}
                    tagsList={incTags}
                    defaultTag={null}
                    sectionTitle="White List тегов"
                    sectionDescription="Обязательные теги"
                    inputPlaceholder="Введите тег и нажмите ','"
                    emptyMessage="Нет обязательных тегов"
                    isBlackList={false}
                    onAdd={addTag}
                    onRemove={removeTag} />
                <fieldset className="action-buttons">
                    <button className="btn-clear" onClick={handleClearAll}>
                    🗑️ Очистить всё
                    </button>
                    
                    <button className="btn-search" onClick={() => onApply({
                        incIngs: [...incIngs],
                        excIngs: [...excIngs],
                        incTags: [...incTags],
                        excTags: [...excTags]
                    })}>
                    🔍 Поиск рецептов
                    </button>
                </fieldset>
            </div>
        </div>
    );
}