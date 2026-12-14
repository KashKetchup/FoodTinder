import { useState, FocusEvent } from "react";
import { Tag } from "../types/Types.tsx";
import "../styles/AutocompleteInput.css";

interface AutocompleteInputProps {
    allTagsList: Tag[];
    tagsList: Tag[];
    defaultTag: Tag | null;
    sectionTitle: string;
    sectionDescription: string;
    inputPlaceholder: string;
    emptyMessage: string;
    isBlackList: boolean;
    onAdd: (tag: Tag, list: Tag[]) => void;
    onRemove: (tag: Tag, list: Tag[]) => void;
}

export function AutocompleteInput({ 
    allTagsList, tagsList, defaultTag,
    sectionTitle, sectionDescription,
    inputPlaceholder, emptyMessage,
    isBlackList, onAdd, onRemove } : AutocompleteInputProps) {
    const [openHint, setOpenHint] = useState(false);

    const [tagsListInput, setTagsListInput] = useState<string>(
        defaultTag !== null ? defaultTag.title : "");

    const filteredSuggestions = allTagsList.filter((tag) =>
        tag.title.toLowerCase().includes(tagsListInput.toLowerCase())).slice(0, 5);

    const handleTagsListAdd = (e: React.KeyboardEvent<HTMLInputElement>) => {
        if (e.key === 'Enter' || e.key === ',') {
            e.preventDefault();
            const tagTitle = tagsListInput.trim().toLowerCase();
            const tagValue = allTagsList.find(
                (tag) => tag.title.toLowerCase() === tagTitle);
            if (tagValue && !tagsList.includes(tagValue)) {
                onAdd(tagValue, tagsList);
                setOpenHint(false);
            }
            setTagsListInput('');
        }
    };

    const handleTagsListRemove = (tagToRemove: Tag) => {
        onRemove(tagToRemove, tagsList);
    };

    const handleSelect = (tag: Tag) => {
        if (tag && !tagsList.includes(tag)) {
            onAdd(tag, tagsList);
            setOpenHint(false);
        }
        setTagsListInput('');
    };

    const handleBlur = (e: FocusEvent<HTMLDivElement>) => {
        if (!e.currentTarget.contains(e.relatedTarget)) {
            setOpenHint(false);
        }
    };

    return (
        <section className={`filter-section ${isBlackList ? "black-list-section" : "white-list-section"}`}>
          <h2 className="section-title">{sectionTitle}</h2>
          <p className="section-description">{sectionDescription}</p>
          <div className="input-box"
            onBlur={(e) => handleBlur(e)}>
            <input
                type="text"
                className="filter-input"
                placeholder={`${inputPlaceholder}`}
                value={tagsListInput}
                onChange={(e) => setTagsListInput(e.target.value)}
                onKeyDown={handleTagsListAdd}
                onFocus={() => setOpenHint(true)} />
            {openHint && filteredSuggestions.length > 0 && (
                <ul className="hint-list">
                {filteredSuggestions.map((tag) => (
                    <li key={tag.id}
                        className="hint-option"
                        tabIndex={-1}
                        onClick={() => handleSelect(tag)} >
                        {tag.title}
                    </li>
                ))}
                </ul>
            )}
          </div>
          
          <div className="tags-container">
            {tagsList.map((tag) => (
              <span key={tag.id} className={`tag ${isBlackList ? "tag-black" : "tag-white"}`}>
                {tag.title}
                <button 
                  className="tag-remove" 
                  onClick={() => handleTagsListRemove(tag)}>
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