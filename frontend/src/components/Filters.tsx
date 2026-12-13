import { useState, useEffect } from "react";
import { useSearchParams } from "react-router-dom";
import { Tag } from "../types/Types.tsx";
import { AutocompleteInput } from "./AutocompleteInput";

interface FiltersProps {
    onApply: () => void;
}

export function Filters({ onApply } : FiltersProps) {
    const [searchParams, setSearchParams] = useSearchParams();

    const [allIngs, setAllIngs] = useState<Tag[]>([]);
    const [allTags, setAllTags] = useState<Tag[]>([]);

    const [incTags, setIncTags] = useState<Tag[]>([]);
    const [excTags, setExcTags] = useState<Tag[]>([]);
    const [incIngs, setIncIngs] = useState<Tag[]>([]);
    const [excIngs, setExcIngs] = useState<Tag[]>([]);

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
        setSearchParams({});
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
        setSearchParams((prevParams) => {
            allList.forEach((elem) => {
                if (elem.tagsList.length === 0) {
                    prevParams.delete(elem.paramName);
                } else {
                    prevParams.set(elem.paramName, 
                        elem.tagsList.map((tag) => tag.id).join(','));
                }
              });
            return prevParams;
        });
    }, [incTags, excTags, incIngs, excIngs])
    
    useEffect(() => {
        fetch("/backend/search")
            .then((res) => res.json())
            .then((data) => {
                setAllIngs(data.ingredients);
                setAllTags(data.tags)
            });
        allList.forEach((elem) => {
            const tags = searchParams.get(elem.paramName);
            if (tags) {
                const ids: number[] = tags.split(',').map((str) => str.trim())
                    .filter((str) => str !== '').map(Number).filter((id) => !Number.isNaN(id));
                elem.update(elem.allTagsList.filter((tag) => ids.includes(tag.id)))
            }
        });
    }, []);

    return (
        <div className="search-container">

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
            
            <div className="action-buttons">
                <button className="btn-clear" onClick={handleClearAll}>
                🗑️ Очистить всё
                </button>
                
                <button className="btn-search" onClick={onApply}>
                🔍 Поиск рецептов
                </button>
            </div>
        </div>
    );
}