import { useState, useEffect } from "react";
import { useSearchParams } from "react-router-dom";
import { Tag } from "../types/Types.tsx";

interface AutocompleteInputProps {
    paramName: string;
    allTagsList: Tag[];
    sectionTitle: string;
    sectionDescription: string;
    inputPlaceholder: string;
    emptyMessage: string;
    isBlackList: boolean;
}

export function AutocompleteInput({ paramName, allTagsList,
    sectionTitle, sectionDescription,
    inputPlaceholder, emptyMessage,
    isBlackList } : AutocompleteInputProps) {
    const [searchParams, setSearchParams] = useSearchParams();
    const [openHint, setOpenHint] = useState(false);

    const [tagsListInput, setTagsListInput] = useState<string>('');

    const [tagsList, setTagsList] = useState<Tag[]>(() => {
        const tags = searchParams.get(paramName);
        if (tags) {
            const ids: number[] = tags.split(',').map((str) => str.trim())
                .filter((str) => str !== '').map(Number).filter((id) => !Number.isNaN(id));
            return allTagsList.filter((tag) => ids.includes(tag.id));
        }
        return [];
    });

    useEffect(() => {
        setSearchParams((prevParams) => {
            if (tagsList.length === 0) {
                prevParams.delete(paramName);
            } else {
                prevParams.set(paramName, tagsList.map((tag) => tag.id).join(','));
            }
            return prevParams;
        }); 
    }, [tagsList, setSearchParams]);

    const filteredSuggestions = allTagsList.filter((tag) =>
        tag.title.toLowerCase().includes(tagsListInput.toLowerCase())).slice(0, 5);

    const handleTagsListAdd = (e: React.KeyboardEvent<HTMLInputElement>) => {
        if (e.key === 'Enter' || e.key === ',') {
            e.preventDefault();
            const tagTitle = tagsListInput.trim().toLowerCase();
            const tagValue = allTagsList.find((tag) => tag.title === tagTitle);
            if (tagValue && !tagsList.includes(tagValue)) {
                setTagsList([...tagsList, tagValue]);
                setOpenHint(false);
            }
            setTagsListInput('');
        }
    };

    const handleTagsListRemove = (tagToRemove: Tag) => {
        setTagsList(tagsList.filter(tag => tag !== tagToRemove));
    };

    const handleSelect = (tag: Tag) => {
        if (tag && !tagsList.includes(tag)) {
            setTagsList([...tagsList, tag]);
            setOpenHint(false);
        }
        setTagsListInput('');
    };

    return (
        <section className={`filter-section ${isBlackList ? "black-list-section" : "white-list-section"}`}>
          <h2 className="section-title">{sectionTitle}</h2>
          <p className="section-description">{sectionDescription}</p>
          
          <input
            type="text"
            className="filter-input"
            placeholder={`${inputPlaceholder}`}
            value={tagsListInput}
            onChange={(e) => setTagsListInput(e.target.value)}
            onKeyDown={handleTagsListAdd}
            onFocus={() => setOpenHint(true)}
            onBlur={() => setTimeout(() => setOpenHint(false), 150)}
          />
          {openHint && filteredSuggestions.length > 0 && (
            <ul className="hint-list">
            {filteredSuggestions.map((tag) => (
                <li className="hint-option"
                key={tag.id}
                onClick={() => handleSelect(tag)}
                >
                {tag.title}
                </li>
            ))}
            </ul>
        )}
          
          <div className="tags-container">
            {tagsList.map((tag) => (
              <span key={tag.id} className={`"tag ${isBlackList ? "tag-black" : "tag-white"}"`}>
                {tag.title}
                <button 
                  className="tag-remove" 
                  onClick={() => handleTagsListRemove(tag)}
                >
                  ×
                </button>
              </span>
            ))}
            {tagsList.length === 0 && (
              <span className="empty-message">{emptyMessage}</span>
            )}
          </div>
        </section>
    );
}